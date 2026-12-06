import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import bidiFactory from 'bidi-js';

const bidi = bidiFactory();

const FONT_REGULAR = '/usr/share/fonts/truetype/noto/NotoKufiArabic-Regular.ttf';
const FONT_BOLD = '/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf';
const FONT_LATIN_REGULAR = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
const FONT_LATIN_BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
const OUTPUT_PATH = path.resolve('public/CivicPulse_Hub_Presentation_10Pages.pdf');

// A4 Landscape dimensions in PDF points
const PAGE_W = 841.89;
const PAGE_H = 595.28;
const MARGIN = 32;

const COLORS = {
  bg: '#060D1A',
  surface: '#0C172B',
  surfaceDark: '#081121',
  border: '#1E293B',
  cyan: '#22D3EE',
  cyanSolid: '#06B6D4',
  emerald: '#10B981',
  amber: '#F59E0B',
  red: '#EF4444',
  sky: '#38BDF8',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textBody: '#CBD5E1',
};

function prepareRtlRuns(doc, rawText, weight = 'Regular', size = 10) {
  const text = String(rawText ?? '');
  if (!text) return { runs: [], totalWidth: 0 };

  const arFont = weight === 'Bold' ? 'Bold' : 'Regular';
  const laFont = weight === 'Bold' ? 'LatinBold' : 'LatinRegular';
  doc.font(arFont);
  const arabicFontObj = doc._font?.font;

  const levelsObj = bidi.getEmbeddingLevels(text, 'rtl');
  const levels = levelsObj.levels;
  const mirroredMap = bidi.getMirroredCharactersMap(text, levels);

  // Unicode BiDi L2 character reordering into visual left-to-right order
  const idx = Array.from({ length: text.length }, (_, k) => k);
  const maxLevel = levels.length ? Math.max(...levels) : 0;
  for (let lvl = maxLevel; lvl >= 1; lvl--) {
    let i = 0;
    while (i < idx.length) {
      if (levels[idx[i]] >= lvl) {
        let j = i;
        while (j < idx.length && levels[idx[j]] >= lvl) j++;
        idx.splice(i, j - i, ...idx.slice(i, j).reverse());
        i = j;
      } else {
        i++;
      }
    }
  }

  const rawRuns = [];
  let curRun = null;
  for (const chIdx of idx) {
    const isRtl = levels[chIdx] % 2 === 1;
    const ch = mirroredMap.get(chIdx) || text[chIdx];
    const cp = ch.codePointAt(0);

    let fontType;
    if (!isRtl) {
      fontType = 'Latin';
    } else if (ch === ' ') {
      fontType = 'Ar';
    } else if (cp >= 0x21 && cp <= 0x7e) {
      fontType = 'Latin';
    } else {
      fontType = arabicFontObj && !arabicFontObj.hasGlyphForCodePoint(cp) ? 'Latin' : 'Ar';
    }

    if (!curRun || curRun.fontType !== fontType || curRun.isRtl !== isRtl) {
      curRun = { fontType, isRtl, chars: [ch] };
      rawRuns.push(curRun);
    } else {
      curRun.chars.push(ch);
    }
  }

  let totalWidth = 0;
  const runs = rawRuns.map((r) => {
    // Re-reverse Arabic RTL runs back to logical order so pdfkit/fontkit OpenType shaping + rtla renders them right-to-left seamlessly
    const str = r.isRtl && r.fontType === 'Ar' ? r.chars.slice().reverse().join('') : r.chars.join('');
    const fontName = r.fontType === 'Latin' ? laFont : arFont;
    const opts = r.isRtl && r.fontType === 'Ar' ? { features: ['rtla'] } : {};
    doc.font(fontName).fontSize(size);
    const w = doc.widthOfString(str, opts);
    totalWidth += w;
    return { str, fontName, opts, w };
  });

  return { runs, totalWidth };
}

function drawPreparedRuns(doc, prepared, startX, y, size, color) {
  let cursorX = startX;
  for (const run of prepared.runs) {
    doc.font(run.fontName).fontSize(size).fillColor(color);
    const yOffset = run.fontName.startsWith('Latin') ? size * 0.22 : 0;
    doc.text(run.str, cursorX, y + yOffset, { lineBreak: false, ...run.opts });
    cursorX += run.w;
  }
}

function drawRtlLine(doc, text, rightX, y, options = {}) {
  const { font = 'Regular', size = 10, color = COLORS.text } = options;
  const prepared = prepareRtlRuns(doc, text, font, size);
  drawPreparedRuns(doc, prepared, rightX - prepared.totalWidth, y, size, color);
  return prepared.totalWidth;
}

function drawLeftAlignedRtl(doc, text, leftX, y, options = {}) {
  const { font = 'Regular', size = 10, color = COLORS.text } = options;
  const prepared = prepareRtlRuns(doc, text, font, size);
  drawPreparedRuns(doc, prepared, leftX, y, size, color);
  return prepared.totalWidth;
}

function drawCenteredRtl(doc, text, centerX, y, options = {}) {
  const { font = 'Regular', size = 10, color = COLORS.text } = options;
  const prepared = prepareRtlRuns(doc, text, font, size);
  drawPreparedRuns(doc, prepared, centerX - prepared.totalWidth / 2, y, size, color);
}

function drawRtlParagraph(doc, text, rightX, startY, maxWidth, options = {}) {
  const {
    font = 'Regular',
    size = 9.5,
    color = COLORS.textBody,
    lineHeight = size * 1.55,
    maxLines = 12,
  } = options;

  const words = String(text).trim().split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    const { totalWidth } = prepareRtlRuns(doc, candidate, font, size);
    if (totalWidth <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  let y = startY;
  for (const line of lines) {
    const prepared = prepareRtlRuns(doc, line, font, size);
    drawPreparedRuns(doc, prepared, rightX - prepared.totalWidth, y, size, color);
    y += lineHeight;
  }
  return y;
}

function drawCard(doc, x, y, w, h, opts = {}) {
  const {
    fill = COLORS.surface,
    stroke = COLORS.border,
    radius = 10,
    lineWidth = 1,
  } = opts;
  doc.save();
  doc.roundedRect(x, y, w, h, radius).fillAndStroke(fill, stroke);
  if (lineWidth !== 1) {
    doc.lineWidth(lineWidth);
  }
  doc.restore();
}

function drawProgressBar(doc, x, y, w, h, percent, barColor = COLORS.cyanSolid) {
  doc.save();
  doc.roundedRect(x, y, w, h, h / 2).fill('#1E293B');
  const fillW = Math.max(4, (w * Math.max(0, Math.min(100, percent))) / 100);
  // Fill from right edge for RTL visual consistency
  doc.roundedRect(x + w - fillW, y, fillW, h, h / 2).fill(barColor);
  doc.restore();
}

function startSlide(doc, pageNum, title, subtitle) {
  if (pageNum > 1) doc.addPage({ size: [PAGE_W, PAGE_H], margin: 0 });
  // Background
  doc.rect(0, 0, PAGE_W, PAGE_H).fill(COLORS.bg);

  // Subtle decorative ambient glows
  doc.save();
  doc.circle(110, 60, 140).fillOpacity(0.05).fill(COLORS.cyanSolid);
  doc.circle(PAGE_W - 90, PAGE_H - 50, 150).fillOpacity(0.04).fill(COLORS.emerald);
  doc.restore();

  // Outer frame
  drawCard(doc, MARGIN, MARGIN, PAGE_W - MARGIN * 2, PAGE_H - MARGIN * 2, {
    fill: COLORS.surfaceDark,
    stroke: '#1E293B',
    radius: 14,
  });

  const innerRight = PAGE_W - MARGIN - 24;
  const innerLeft = MARGIN + 24;

  // Slide Header
  drawRtlLine(
    doc,
    `CivicPulse Hub — رادار المبادرات والاحتياجات المحلية · ${subtitle}`,
    innerRight,
    MARGIN + 18,
    { font: 'Bold', size: 8.5, color: COLORS.cyan }
  );

  drawRtlLine(doc, title, innerRight, MARGIN + 35, {
    font: 'Bold',
    size: 16,
    color: COLORS.text,
  });

  // Page badge on top-left
  drawCard(doc, innerLeft, MARGIN + 20, 68, 24, {
    fill: COLORS.surface,
    stroke: '#0E7490',
    radius: 6,
  });
  drawCenteredRtl(doc, `${String(pageNum).padStart(2, '0')} / 10`, innerLeft + 34, MARGIN + 26, {
    font: 'Bold',
    size: 9.5,
    color: COLORS.cyan,
  });

  // Header divider
  doc
    .moveTo(innerLeft, MARGIN + 68)
    .lineTo(innerRight, MARGIN + 68)
    .lineWidth(0.8)
    .strokeColor('#1E293B')
    .stroke();

  // Footer divider & copy
  const footerY = PAGE_H - MARGIN - 28;
  doc
    .moveTo(innerLeft, footerY)
    .lineTo(innerRight, footerY)
    .lineWidth(0.8)
    .strokeColor('#1E293B')
    .stroke();

  drawRtlLine(
    doc,
    'عرض تحكيمي — هاكتون شراع 2026 · بيانات تجريبية توضيحية',
    innerRight,
    footerY + 8,
    { font: 'Regular', size: 8, color: COLORS.textMuted }
  );

  drawLeftAlignedRtl(doc, `صفحة ${pageNum} من 10`, innerLeft, footerY + 8, {
    font: 'Regular',
    size: 8,
    color: COLORS.textMuted,
  });

  return {
    left: innerLeft,
    right: innerRight,
    top: MARGIN + 82,
    bottom: footerY - 12,
    width: innerRight - innerLeft,
  };
}

function buildPdf() {
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });

  const doc = new PDFDocument({
    size: [PAGE_W, PAGE_H],
    margin: 0,
    info: {
      Title: 'CivicPulse Hub — رادار المبادرات والاحتياجات المحلية (عرض المشروع)',
      Author: 'CivicPulse Hub Team — هاكتون شراع 2026',
      Subject: 'عرض تقديمي من 10 صفحات يوثق كل واجهات منصة CivicPulse Hub',
    },
  });

  doc.registerFont('Regular', FONT_REGULAR);
  doc.registerFont('Bold', FONT_BOLD);
  doc.registerFont('LatinRegular', FONT_LATIN_REGULAR);
  doc.registerFont('LatinBold', FONT_LATIN_BOLD);

  const stream = fs.createWriteStream(OUTPUT_PATH);
  doc.pipe(stream);

  // =========================================================================
  // PAGE 1: Cover, Problem, Solution & Impact
  // =========================================================================
  {
    const area = startSlide(
      doc,
      1,
      'CivicPulse Hub — رادار المبادرات والاحتياجات المحلية',
      'الملخص التنفيذي والمشكلة والحل'
    );

    // Right hero card
    const heroW = 315;
    const heroX = area.right - heroW;
    drawCard(doc, heroX, area.top, heroW, 385, { fill: COLORS.surface, stroke: '#0E7490' });

    drawRtlLine(doc, 'هاكتون شراع 2026', heroX + heroW - 20, area.top + 22, {
      font: 'Bold',
      size: 14,
      color: COLORS.cyan,
    });
    drawRtlLine(doc, 'منصة عربية RTL متكاملة للتنسيق المجتمعي', heroX + heroW - 20, area.top + 48, {
      font: 'Bold',
      size: 11,
      color: COLORS.text,
    });
    drawRtlParagraph(
      doc,
      'تحول منصة CivicPulse Hub احتياجات الأحياء اليومية المتناثرة إلى سجل ذكي موحد يربط البلاغ بالمبادرة والمورد المناسب، مع كشف التكرار ورصد الفجوات وتوثيق الأثر حتى الإغلاق المجتمعي.',
      heroX + heroW - 20,
      area.top + 82,
      heroW - 40,
      { size: 9.5, color: COLORS.textBody }
    );

    // 3 hero stats
    const statW = (heroW - 56) / 3;
    const stats = [
      { n: '10', label: 'واجهات شاملة' },
      { n: '6', label: 'قطاعات أحياء' },
      { n: '6', label: 'مراحل رحلة' },
    ];
    stats.forEach((st, idx) => {
      const sx = heroX + 20 + idx * (statW + 8);
      drawCard(doc, sx, area.top + 275, statW, 76, { fill: COLORS.surfaceDark });
      drawCenteredRtl(doc, st.n, sx + statW / 2, area.top + 290, {
        font: 'Bold',
        size: 17,
        color: idx === 1 ? COLORS.emerald : COLORS.cyan,
      });
      drawCenteredRtl(doc, st.label, sx + statW / 2, area.top + 322, {
        font: 'Regular',
        size: 8,
        color: COLORS.textMuted,
      });
    });

    // Left 2 columns: Problem & Solution + Beneficiaries
    const leftW = area.width - heroW - 18;
    const colW = (leftW - 14) / 2;

    drawCard(doc, area.left + colW + 14, area.top, colW, 185);
    drawRtlLine(doc, '01. المشكلة الميدانية', area.left + colW * 2 + 14 - 16, area.top + 18, {
      font: 'Bold',
      size: 11,
      color: COLORS.amber,
    });
    drawRtlParagraph(
      doc,
      'تتشتت بلاغات المياه والإنارة والنظافة واحتياجات الأسر عبر مجموعات غير منظمة، مما يؤدي إلى تكرار البلاغات وغياب الأولويات وصعوبة توجيه المبادرات التطوعية والبلدية بدقة.',
      area.left + colW * 2 + 14 - 16,
      area.top + 48,
      colW - 32,
      { size: 9 }
    );

    drawCard(doc, area.left, area.top, colW, 185);
    drawRtlLine(doc, '02. الحل المقترح', area.left + colW - 16, area.top + 18, {
      font: 'Bold',
      size: 11,
      color: COLORS.cyan,
    });
    drawRtlParagraph(
      doc,
      'رادار احتياجات مركزي يصنف النصوص إرشادياً مع تفسير السبب، يكشف الازدواجية، يرصد الفجوات غير المغطاة، ويطابق الحاجة مع المورد المتاح بسجل زمني موثق.',
      area.left + colW - 16,
      area.top + 48,
      colW - 32,
      { size: 9 }
    );

    drawCard(doc, area.left, area.top + 200, leftW, 185);
    drawRtlLine(
      doc,
      '03. الفئات المستفيدة والأثر المتوقع',
      area.left + leftW - 18,
      area.top + 218,
      { font: 'Bold', size: 11, color: COLORS.emerald }
    );
    const items = [
      '• سكان الأحياء ولجان التنسيق المحلية: رفع الاحتياج بسهولة وحماية الخصوصية ومتابعة الحالة بشفافية.',
      '• المبادرات الشبابية والجمعيات الأهلية: توجيه الموارد التطوعية نحو الاحتياجات الحقيقية غير المغطاة.',
      '• الوحدات البلدية وشركاء التنمية: تقليص الازدواجية وقياس زمن الاستجابة ونسب الإغلاق بمؤشرات دقيقة.',
    ];
    let py = area.top + 250;
    for (const line of items) {
      py = drawRtlParagraph(doc, line, area.left + leftW - 18, py, leftW - 36, {
        size: 9,
        lineHeight: 15,
      }) + 6;
    }
  }

  // =========================================================================
  // PAGE 2: Dashboard Interface
  // =========================================================================
  {
    const area = startSlide(
      doc,
      2,
      'واجهة 1: لوحة القيادة والمؤشرات التنفيذية المحسوبة',
      'متابعة مركزية محسوبة من حالة التطبيق (بيانات تجريبية)'
    );

    const kpis = [
      { label: 'إجمالي البلاغات', val: '8', sub: 'منها 2 قيد التحقق', color: COLORS.cyan },
      { label: 'البلاغات المفتوحة', val: '2', sub: 'بانتظار الفرز', color: COLORS.amber },
      { label: 'قيد المعالجة', val: '2', sub: 'تحت التنفيذ', color: COLORS.sky },
      { label: 'البلاغات المغلقة', val: '2', sub: 'تم التحقق منها', color: COLORS.emerald },
      { label: 'المبادرات النشطة', val: '3', sub: 'من أصل 4 مبادرات', color: COLORS.cyan },
      { label: 'نسبة الاستجابة', val: '50%', sub: 'جاري + مغلق', color: COLORS.emerald },
    ];
    const kpiW = (area.width - 5 * 10) / 6;
    kpis.forEach((k, idx) => {
      // Render RTL order from right to left
      const kx = area.right - kpiW - idx * (kpiW + 10);
      drawCard(doc, kx, area.top, kpiW, 88, { fill: COLORS.surface });
      drawRtlLine(doc, k.label, kx + kpiW - 12, area.top + 12, {
        font: 'Regular',
        size: 8.2,
        color: COLORS.textMuted,
      });
      drawRtlLine(doc, k.val, kx + kpiW - 12, area.top + 34, {
        font: 'Bold',
        size: 18,
        color: k.color,
      });
      drawRtlLine(doc, k.sub, kx + kpiW - 12, area.top + 66, {
        font: 'Regular',
        size: 7.5,
        color: COLORS.textMuted,
      });
    });

    // Bottom split
    const queueW = 440;
    const rightColX = area.right - queueW;
    drawCard(doc, rightColX, area.top + 104, queueW, 282, { fill: COLORS.surface });
    drawRtlLine(doc, 'قائمة البلاغات النشطة حسب الأولوية', rightColX + queueW - 18, area.top + 120, {
      font: 'Bold',
      size: 11,
      color: COLORS.text,
    });

    const rows = [
      { code: 'CP-2026-101', title: 'نقص حاد في ضخ مياه الشرب في حي السلام', pr: 'حرجة', st: 'قيد المعالجة', col: COLORS.red },
      { code: 'CP-2026-103', title: 'تعطل أعمدة الإنارة في طريق المدرسة بالقطاع الشرقي', pr: 'عالية', st: 'قيد التحقق', col: COLORS.amber },
      { code: 'CP-2026-105', title: 'حاجة إلى حقائب ومستلزمات مدرسية لأسر متعففة', pr: 'عالية', st: 'قيد المعالجة', col: COLORS.amber },
      { code: 'CP-2026-108', title: 'حاجة لتوفير سلال غذائية وبطانيات شتوية جنوباً', pr: 'عالية', st: 'قيد التحقق', col: COLORS.amber },
      { code: 'CP-2026-104', title: 'تراكم النفايات قرب الحاويات بالحي الجامعي', pr: 'متوسطة', st: 'مفتوح', col: COLORS.cyan },
    ];
    rows.forEach((r, idx) => {
      const ry = area.top + 150 + idx * 44;
      drawCard(doc, rightColX + 14, ry, queueW - 28, 36, { fill: COLORS.surfaceDark });
      drawRtlLine(doc, `${r.code} · ${r.title}`, rightColX + queueW - 24, ry + 11, {
        font: 'Bold',
        size: 8.3,
        color: COLORS.text,
      });
      drawRtlLine(doc, `${r.pr} · ${r.st}`, rightColX + 95, ry + 11, {
        font: 'Bold',
        size: 8,
        color: r.col,
      });
    });

    // Left column: Initiatives Progress
    const progW = area.width - queueW - 16;
    drawCard(doc, area.left, area.top + 104, progW, 282, { fill: COLORS.surface });
    drawRtlLine(doc, 'تقدم المبادرات المجتمعية', area.left + progW - 18, area.top + 120, {
      font: 'Bold',
      size: 11,
      color: COLORS.text,
    });

    const initBars = [
      { name: 'مبادرة سقيا الحي وإدارة الطوارئ المائية', pct: 68, meta: '240 مستفيداً مستهدفاً' },
      { name: 'مبادرة الممرات الآمنة والإنارة الشمسية', pct: 82, meta: '650 مستفيداً مستهدفاً' },
      { name: 'مبادرة حقيبتي لدعم الطلبة المتعففين', pct: 55, meta: '120 مستفيداً مستهدفاً' },
      { name: 'مبادرة الحي الجامعي النظيف وإعادة الفرز', pct: 30, meta: '400 مستفيد مستهدف' },
    ];
    initBars.forEach((b, idx) => {
      const by = area.top + 152 + idx * 54;
      drawRtlLine(doc, b.name, area.left + progW - 18, by, {
        font: 'Bold',
        size: 8.5,
        color: COLORS.textBody,
      });
      drawRtlLine(doc, `${b.pct}%`, area.left + 44, by, {
        font: 'Bold',
        size: 8.5,
        color: COLORS.cyan,
      });
      drawProgressBar(doc, area.left + 18, by + 18, progW - 36, 7, b.pct, COLORS.cyanSolid);
      drawRtlLine(doc, b.meta, area.left + progW - 18, by + 29, {
        font: 'Regular',
        size: 7.5,
        color: COLORS.textMuted,
      });
    });
  }

  // =========================================================================
  // PAGE 3: Needs Radar Map Interface
  // =========================================================================
  {
    const area = startSlide(
      doc,
      3,
      'واجهة 2: رادار الاحتياجات والمخطط الجغرافي القطاعي',
      'تمثيل جغرافي تجريبي مصرح به وقابل للاستبدال عبر MapProviderAdapter'
    );

    const mapW = 435;
    const mapX = area.right - mapW;
    drawCard(doc, mapX, area.top, mapW, 385, { fill: COLORS.surfaceDark, stroke: '#0E7490' });

    // Grid inside map
    doc.save();
    for (let gx = mapX + 40; gx < mapX + mapW; gx += 45) {
      doc.moveTo(gx, area.top + 12).lineTo(gx, area.top + 373).lineWidth(0.4).strokeColor('#1E293B').stroke();
    }
    for (let gy = area.top + 40; gy < area.top + 380; gy += 45) {
      doc.moveTo(mapX + 12, gy).lineTo(mapX + mapW - 12, gy).lineWidth(0.4).strokeColor('#1E293B').stroke();
    }
    doc.restore();

    // Draw 6 schematic district boxes inside map
    const zones = [
      { name: 'حي السلام', x: mapX + 26, y: area.top + 26, w: 155, h: 112, pts: [{ dx: 65, dy: 50, c: COLORS.red }, { dx: 95, dy: 72, c: COLORS.amber }] },
      { name: 'القطاع الشرقي', x: mapX + 195, y: area.top + 26, w: 215, h: 112, pts: [{ dx: 110, dy: 58, c: COLORS.amber }] },
      { name: 'الحي الجامعي', x: mapX + 26, y: area.top + 150, w: 130, h: 115, pts: [{ dx: 65, dy: 62, c: COLORS.cyan }] },
      { name: 'وسط المدينة', x: mapX + 168, y: area.top + 150, w: 132, h: 115, pts: [{ dx: 55, dy: 52, c: COLORS.emerald }, { dx: 82, dy: 78, c: COLORS.emerald }] },
      { name: 'القطاع الغربي', x: mapX + 312, y: area.top + 150, w: 98, h: 115, pts: [{ dx: 48, dy: 58, c: COLORS.amber }] },
      { name: 'القطاع الجنوبي', x: mapX + 26, y: area.top + 278, w: 384, h: 84, pts: [{ dx: 190, dy: 44, c: COLORS.amber }] },
    ];

    zones.forEach((z) => {
      drawCard(doc, z.x, z.y, z.w, z.h, { fill: '#0D1B34', stroke: '#334155', radius: 8 });
      drawCenteredRtl(doc, z.name, z.x + z.w / 2, z.y + 10, {
        font: 'Bold',
        size: 8.5,
        color: COLORS.textMuted,
      });
      z.pts.forEach((pt) => {
        doc.save();
        doc.circle(z.x + pt.dx, z.y + pt.dy, 11).fillOpacity(0.24).fill(pt.c);
        doc.circle(z.x + pt.dx, z.y + pt.dy, 5.5).fillOpacity(1).fill(pt.c);
        doc.restore();
      });
    });

    // Left details column
    const sideW = area.width - mapW - 18;
    drawCard(doc, area.left, area.top, sideW, 184, { fill: COLORS.surface });
    drawRtlLine(doc, 'مزايا رادار الاحتياجات التفاعلي', area.left + sideW - 16, area.top + 16, {
      font: 'Bold',
      size: 11,
      color: COLORS.cyan,
    });
    const radarBullets = [
      '• بحث وتصفية فورية حسب الفئة والأولوية والحي.',
      '• تمييز النقاط باللون والشكل والرمز معاً لإمكانية الوصول.',
      '• لوحة معاينة فورية لتفاصيل البلاغ وتحديث حالته.',
      '• تصريح واضح بأنه مخطط تجريبي دون اتصال GPS فعلي.',
    ];
    let ry = area.top + 46;
    for (const b of radarBullets) {
      ry = drawRtlParagraph(doc, b, area.left + sideW - 16, ry, sideW - 32, {
        size: 8.8,
        lineHeight: 14,
      }) + 6;
    }

    drawCard(doc, area.left, area.top + 198, sideW, 187, { fill: COLORS.surface });
    drawRtlLine(doc, 'عقد MapProviderAdapter', area.left + sideW - 16, area.top + 214, {
      font: 'Bold',
      size: 11,
      color: COLORS.emerald,
    });
    drawRtlParagraph(
      doc,
      'فصل طبقة الرسم الجغرافي يسمح باستبدال المخطط التجريبي بخدمة Mapbox GL أو Google Maps بمجرد توفر مفتاح API وإذن الموقع من المستخدم، دون تغيير منطق البلاغات أو قواعد البيانات.',
      area.left + sideW - 16,
      area.top + 244,
      sideW - 32,
      { size: 8.8, lineHeight: 14.5 }
    );
    drawRtlLine(doc, 'دليل الأولوية: أحمر (حرجة) · كهرماني (عالية) · سماوي (متوسطة)', area.left + sideW - 16, area.top + 345, {
      font: 'Bold',
      size: 8,
      color: COLORS.amber,
    });
  }

  // =========================================================================
  // PAGE 4: Reports CRUD, Input Validation & PII Guard
  // =========================================================================
  {
    const area = startSlide(
      doc,
      4,
      'واجهة 3: إدارة البلاغات ونموذج الإدخال وحماية الخصوصية',
      'عمليات CRUD كاملة مع التحقق من المدخلات ودرع الخصوصية PII Guard'
    );

    const tableW = 470;
    const tableX = area.right - tableW;
    drawCard(doc, tableX, area.top, tableW, 385, { fill: COLORS.surface });
    drawRtlLine(doc, 'جدول البلاغات (بحث عام · تصفية · فرز · تعديل وحذف)', tableX + tableW - 16, area.top + 16, {
      font: 'Bold',
      size: 10.5,
      color: COLORS.cyan,
    });

    const tRows = [
      ['CP-2026-101', 'نقص ضخ مياه الشرب بحي السلام', 'المياه', 'قيد المعالجة'],
      ['CP-2026-102', 'انقطاع مياه الشرب بالمربع الثالث', 'المياه', 'مفتوح'],
      ['CP-2026-103', 'تعطل أعمدة الإنارة في طريق المدرسة', 'الإنارة', 'قيد التحقق'],
      ['CP-2026-104', 'تراكم النفايات بالحي الجامعي', 'النظافة', 'مفتوح'],
      ['CP-2026-105', 'حقائب ومستلزمات مدرسية للطلبة', 'التعليم', 'قيد المعالجة'],
      ['CP-2026-106', 'تأهيل إنارة وممر المشاة الآمن', 'الإنارة', 'مغلق'],
      ['CP-2026-108', 'سلال غذائية وبطانيات شتوية جنوباً', 'الدعم', 'قيد التحقق'],
    ];

    tRows.forEach((tr, idx) => {
      const y = area.top + 48 + idx * 45;
      drawCard(doc, tableX + 14, y, tableW - 28, 37, { fill: COLORS.surfaceDark });
      drawRtlLine(doc, tr[0], tableX + tableW - 24, y + 11, { font: 'Bold', size: 8, color: COLORS.cyan });
      drawRtlLine(doc, tr[1], tableX + tableW - 108, y + 11, { font: 'Regular', size: 8.3, color: COLORS.text });
      drawRtlLine(doc, tr[2], tableX + 145, y + 11, { font: 'Regular', size: 8, color: COLORS.textMuted });
      drawRtlLine(doc, tr[3], tableX + 75, y + 11, {
        font: 'Bold',
        size: 8,
        color: tr[3] === 'مغلق' ? COLORS.emerald : COLORS.amber,
      });
    });

    const sideW = area.width - tableW - 16;
    drawCard(doc, area.left, area.top, sideW, 185, { fill: COLORS.surface });
    drawRtlLine(doc, 'نموذج إضافة البلاغ الذكي', area.left + sideW - 16, area.top + 16, {
      font: 'Bold',
      size: 10.5,
      color: COLORS.text,
    });
    drawRtlParagraph(
      doc,
      'يتضمن حقول العنوان، الوصف، الفئة، القطاع، الموقع النصي، الأولوية، الحالة، ومرفقاً اختيارياً. يقترح المحرك المحلي الفئة والأولوية فورياً أثناء الكتابة مع تحقق صارم وتنقية ضد ثغرات XSS.',
      area.left + sideW - 16,
      area.top + 46,
      sideW - 32,
      { size: 8.8, lineHeight: 14.5 }
    );

    drawCard(doc, area.left, area.top + 200, sideW, 185, { fill: COLORS.surfaceDark, stroke: COLORS.amber });
    drawRtlLine(doc, 'درع الخصوصية (PII Guard)', area.left + sideW - 16, area.top + 216, {
      font: 'Bold',
      size: 10.5,
      color: COLORS.amber,
    });
    drawRtlParagraph(
      doc,
      'يفحص النظام النص الحر تلقائياً لاكتشاف أرقام الهواتف أو البريد الإلكتروني التي قد يدخلها المُبلّغ، ويعرض تنبيهاً فورياً مع زر «حجب البيانات الشخصية تلقائياً» لحماية الخصوصية.',
      area.left + sideW - 16,
      area.top + 246,
      sideW - 32,
      { size: 8.8, lineHeight: 14.5 }
    );
  }

  // =========================================================================
  // PAGE 5: Report Journey & Proof of Closure
  // =========================================================================
  {
    const area = startSlide(
      doc,
      5,
      'واجهة 4: رحلة البلاغ (6 مراحل) وإثبات الإغلاق المجتمعي',
      'توثيق القيمة المضافة من لحظة الرصد حتى التحقق بعد التنفيذ'
    );

    const stages = [
      { t: '1. الاستلام والتوثيق', d: 'تسجيل الحاجة وتحديد الحي والموقع' },
      { t: '2. التحليل والتكرار', d: 'تصنيف إرشادي وكشف الازدواجية' },
      { t: '3. التحقق والأولوية', d: 'مراجعة المنسق وتأكيد الأثر الفعلي' },
      { t: '4. مطابقة الموارد', d: 'الربط بمبادرة ومورد متاح في الحي' },
      { t: '5. التنسيق الميداني', d: 'إسناد الفريق وتوثيق التنفيذ' },
      { t: '6. الإغلاق والتحقق', d: 'تأكيد المستفيد وتقييم قبل/بعد' },
    ];
    const stW = (area.width - 5 * 8) / 6;
    stages.forEach((s, idx) => {
      const sx = area.right - stW - idx * (stW + 8);
      drawCard(doc, sx, area.top, stW, 118, { fill: COLORS.surface, stroke: '#0E7490' });
      drawRtlLine(doc, 'منجز', sx + 36, area.top + 14, { font: 'Bold', size: 7.5, color: COLORS.emerald });
      drawRtlLine(doc, s.t, sx + stW - 10, area.top + 36, { font: 'Bold', size: 8.2, color: COLORS.cyan });
      drawRtlParagraph(doc, s.d, sx + stW - 10, area.top + 60, stW - 20, {
        size: 7.8,
        lineHeight: 12.5,
      });
    });

    // Proof of Closure Showcase
    drawCard(doc, area.left, area.top + 134, area.width, 251, { fill: COLORS.surface });
    drawRtlLine(
      doc,
      'نموذج عملي موثق: CP-2026-106 — إعادة تأهيل إنارة وممر المشاة الآمن بوسط المدينة',
      area.right - 18,
      area.top + 152,
      { font: 'Bold', size: 11, color: COLORS.text }
    );
    drawRtlLine(doc, 'تقييم الرضا المجتمعي: 5 / 5', area.left + 155, area.top + 152, {
      font: 'Bold',
      size: 10,
      color: COLORS.emerald,
    });

    const halfW = (area.width - 48) / 2;
    drawCard(doc, area.right - 16 - halfW, area.top + 186, halfW, 130, { fill: COLORS.surfaceDark });
    drawRtlLine(doc, 'الوضع قبل المعالجة', area.right - 32, area.top + 202, {
      font: 'Bold',
      size: 10,
      color: COLORS.amber,
    });
    drawRtlParagraph(
      doc,
      'ضعف الإضاءة الليلية وتلاشي علامات عبور المشاة أمام المركز الصحي العام في وسط المدينة، مما شكل خطورة على كبار السن والمراجعين مساءً.',
      area.right - 32,
      area.top + 230,
      halfW - 32,
      { size: 9 }
    );

    drawCard(doc, area.left + 16, area.top + 186, halfW, 130, { fill: COLORS.surfaceDark, stroke: COLORS.emerald });
    drawRtlLine(doc, 'الوضع بعد المعالجة (إثبات الإغلاق)', area.left + halfW, area.top + 202, {
      font: 'Bold',
      size: 10,
      color: COLORS.emerald,
    });
    drawRtlParagraph(
      doc,
      'تركيب 4 كشافات شمسية LED عبر مبادرة الممرات الآمنة وتخطيط ممر المشاة بطلاء عاكس معتمد، وتم التحقق الميداني ليلاً بواسطة لجنة الحي الصحي.',
      area.left + halfW,
      area.top + 230,
      halfW - 32,
      { size: 9 }
    );

    drawRtlLine(
      doc,
      'تتيح الواجهة للجنة الحي أو المستفيد توثيق التحقق وإغلاق البلاغ مباشرة مع حفظ النتيجة في السجل الزمني.',
      area.right - 18,
      area.top + 338,
      { font: 'Regular', size: 8.5, color: COLORS.textMuted }
    );
  }

  // =========================================================================
  // PAGE 6: Explainable AI & Duplicate Detection
  // =========================================================================
  {
    const area = startSlide(
      doc,
      6,
      'واجهة 5: التحليل الذكي القابل للتفسير وكشف الازدواجية',
      'تصنيف عربي محلي مفسر بدون ادعاء اتصال LLM خارجي'
    );

    const halfW = (area.width - 16) / 2;

    // Right panel: Explainable Classifier
    drawCard(doc, area.right - halfW, area.top, halfW, 385, { fill: COLORS.surface });
    drawRtlLine(doc, '1. محرك التصنيف واستخراج الكلمات المفتاحية', area.right - 16, area.top + 18, {
      font: 'Bold',
      size: 11,
      color: COLORS.cyan,
    });
    drawCard(doc, area.right - halfW + 16, area.top + 50, halfW - 32, 95, { fill: COLORS.surfaceDark });
    drawRtlLine(doc, 'النص المختبر: نقص حاد في ضخ مياه الشرب في حي السلام', area.right - 28, area.top + 64, {
      font: 'Bold',
      size: 8.8,
      color: COLORS.text,
    });
    drawRtlLine(doc, 'الفئة المقترحة: المياه والصرف · الأولوية: حرجة · ثقة إرشادية: 84%', area.right - 28, area.top + 90, {
      font: 'Bold',
      size: 8.5,
      color: COLORS.emerald,
    });
    drawRtlLine(doc, 'الكلمات المستخرجة: مياه · شرب · ضخ · انقطاع · خزان', area.right - 28, area.top + 116, {
      font: 'Regular',
      size: 8,
      color: COLORS.cyan,
    });

    drawRtlLine(doc, 'تفسير القرار الإرشادي (Explainability):', area.right - 16, area.top + 164, {
      font: 'Bold',
      size: 9.5,
      color: COLORS.text,
    });
    drawRtlParagraph(
      doc,
      'تم ترجيح فئة المياه والصرف بناءً على تطابق مؤشرات دلالية عالية الوزن في العنوان والوصف، وتقدير الأولوية الحرجة لوجود إشارات انقطاع شامل. النتيجة تقدير إرشادي يدعم المنسق ولا يصدر قراراً آلياً منفرداً.',
      area.right - 16,
      area.top + 190,
      halfW - 32,
      { size: 8.8 }
    );
    drawCard(doc, area.right - halfW + 16, area.top + 295, halfW - 32, 68, { fill: COLORS.surfaceDark, stroke: COLORS.amber });
    drawRtlLine(doc, 'عقد LlmClassifierAdapter المفصول:', area.right - 28, area.top + 308, {
      font: 'Bold',
      size: 8.5,
      color: COLORS.amber,
    });
    drawRtlParagraph(
      doc,
      'لا يوجد نموذج خارجي متصل حالياً؛ الطبقة جاهزة لتوصيل Gemini أو أي مزود LLM عبر خادم خلفي آمن.',
      area.right - 28,
      area.top + 328,
      halfW - 56,
      { size: 8 }
    );

    // Left panel: Duplicate Detection
    drawCard(doc, area.left, area.top, halfW, 385, { fill: COLORS.surface });
    drawRtlLine(doc, '2. محرك كشف الازدواجية وتوحيد البلاغات', area.left + halfW - 16, area.top + 18, {
      font: 'Bold',
      size: 11,
      color: COLORS.amber,
    });
    drawCard(doc, area.left + 16, area.top + 50, halfW - 32, 180, { fill: COLORS.surfaceDark, stroke: '#0E7490' });
    drawRtlLine(doc, 'تشابه مركب: 74% — تطابق الفئة + حي السلام + تقارب نصي', area.left + halfW - 28, area.top + 64, {
      font: 'Bold',
      size: 8.5,
      color: COLORS.cyan,
    });
    drawRtlLine(doc, 'البلاغ المرجعي (CP-2026-101):', area.left + halfW - 28, area.top + 96, {
      font: 'Bold',
      size: 8.3,
      color: COLORS.text,
    });
    drawRtlLine(doc, 'نقص حاد في ضخ مياه الشرب في حي السلام — المربع الثالث', area.left + halfW - 28, area.top + 114, {
      font: 'Regular',
      size: 8,
      color: COLORS.textMuted,
    });
    drawRtlLine(doc, 'البلاغ المرشح للتكرار (CP-2026-102):', area.left + halfW - 28, area.top + 146, {
      font: 'Bold',
      size: 8.3,
      color: COLORS.amber,
    });
    drawRtlLine(doc, 'انقطاع مياه الشرب عن المربع الثالث بحي السلام — شارع الأمل', area.left + halfW - 28, area.top + 164, {
      font: 'Regular',
      size: 8,
      color: COLORS.textMuted,
    });
    drawRtlLine(doc, 'إجراءات المنسق: [ تأكيد الربط كتكرار ]  أو  [ تجاهل التشابه ]', area.left + halfW - 28, area.top + 198, {
      font: 'Bold',
      size: 8.2,
      color: COLORS.emerald,
    });

    drawRtlParagraph(
      doc,
      'تعتمد الخوارزمية على تطبيع العربية (إزالة التشكيل وتوحيد الألف والتاء المربوطة) وحساب معامل Jaccard للأحاديات والثنائيات مع تطابق القطاع والفئة لمنع هدر الموارد.',
      area.left + halfW - 16,
      area.top + 252,
      halfW - 32,
      { size: 8.8 }
    );
  }

  // =========================================================================
  // PAGE 7: Initiatives, Resources, Matching & Gap Detection
  // =========================================================================
  {
    const area = startSlide(
      doc,
      7,
      'واجهة 6: المبادرات والموارد والمطابقة ورصد الفجوات',
      'مواءمة العرض مع الطلب واكتشاف الاحتياجات غير المغطاة'
    );

    const halfW = (area.width - 16) / 2;

    // Matching
    drawCard(doc, area.right - halfW, area.top, halfW, 385, { fill: COLORS.surface });
    drawRtlLine(doc, 'المطابقة المقترحة وتفسير سبب الاختيار', area.right - 16, area.top + 18, {
      font: 'Bold',
      size: 11,
      color: COLORS.cyan,
    });

    const matches = [
      {
        title: 'CP-2026-103 ↔ كشافات إنارة LED بالطاقة الشمسية',
        score: '99%',
        why: 'تطابق التخصص (الإنارة والسلامة) · نطاق جغرافي متطابق (القطاع الشرقي) · متوفر بالكامل (14 وحدة).',
      },
      {
        title: 'CP-2026-104 ↔ طاقم ومركبة رفع نفايات مسائية',
        score: '99%',
        why: 'تطابق التخصص (النظافة) · نطاق جغرافي متطابق (الحي الجامعي) · متوفر بالكامل (3 نوبات).',
      },
      {
        title: 'CP-2026-108 ↔ سلال غذائية وبطانيات شتوية',
        score: '95%',
        why: 'تطابق التخصص (الدعم المجتمعي) · نطاق جغرافي متطابق (القطاع الجنوبي) · متوفر بالكامل (60 حزمة).',
      },
    ];
    matches.forEach((m, idx) => {
      const y = area.top + 50 + idx * 105;
      drawCard(doc, area.right - halfW + 16, y, halfW - 32, 92, { fill: COLORS.surfaceDark });
      drawRtlLine(doc, m.title, area.right - 28, y + 14, { font: 'Bold', size: 8.5, color: COLORS.text });
      drawRtlLine(doc, `مواءمة ${m.score}`, area.right - halfW + 74, y + 14, {
        font: 'Bold',
        size: 8.5,
        color: COLORS.emerald,
      });
      drawRtlParagraph(doc, `سبب المطابقة: ${m.why}`, area.right - 28, y + 40, halfW - 56, {
        size: 8,
        color: COLORS.textMuted,
      });
    });

    // Gap Detection + Initiatives/Resources CRUD
    drawCard(doc, area.left, area.top, halfW, 385, { fill: COLORS.surface });
    drawRtlLine(doc, 'رصد الفجوات غير المغطاة وإطلاق المبادرات', area.left + halfW - 16, area.top + 18, {
      font: 'Bold',
      size: 11,
      color: COLORS.amber,
    });

    drawCard(doc, area.left + 16, area.top + 50, halfW - 32, 130, { fill: COLORS.surfaceDark, stroke: COLORS.amber });
    drawRtlLine(doc, 'فجوة مرصودة: الدعم المجتمعي — القطاع الجنوبي', area.left + halfW - 28, area.top + 66, {
      font: 'Bold',
      size: 9,
      color: COLORS.amber,
    });
    drawRtlParagraph(
      doc,
      'لا توجد مبادرة نشطة لهذا التخصص في القطاع الجنوبي رغم وجود البلاغ CP-2026-108. تتيح الواجهة زر «إطلاق مبادرة تغطي الفجوة» لإنشاء المبادرة وربط البلاغ تلقائياً بنقرة واحدة.',
      area.left + halfW - 28,
      area.top + 92,
      halfW - 56,
      { size: 8.3 }
    );

    drawCard(doc, area.left + 16, area.top + 196, halfW - 32, 165, { fill: COLORS.surfaceDark });
    drawRtlLine(doc, 'إدارة المبادرات والموارد والجهات المشاركة', area.left + halfW - 28, area.top + 212, {
      font: 'Bold',
      size: 9.5,
      color: COLORS.text,
    });
    drawRtlParagraph(
      doc,
      '• إضافة وتعديل وحذف المبادرات وتحديث نسب الإنجاز.\n• إدارة مخزون الموارد الكمية (متوفر / جزئي / مخصص).\n• دليل الجهات التطوعية والجمعيات الأهلية والوحدات البلدية الشريكة.',
      area.left + halfW - 28,
      area.top + 240,
      halfW - 56,
      { size: 8.5, lineHeight: 15 }
    );
  }

  // =========================================================================
  // PAGE 8: Coordination & Emergency Safety Box
  // =========================================================================
  {
    const area = startSlide(
      doc,
      8,
      'واجهة 7: الاستجابة والتنسيق وصندوق توجيه الطوارئ',
      'تعيين الفرق وسجل زمني موحد مع التزام صريح بحدود السلامة'
    );

    // Mandatory Emergency Box
    drawCard(doc, area.left, area.top, area.width, 96, {
      fill: '#220E14',
      stroke: COLORS.red,
    });
    drawRtlLine(
      doc,
      'تنبيه مهم: المنصة ليست خدمة طوارئ أو إسعاف أو استجابة فورية',
      area.right - 20,
      area.top + 16,
      { font: 'Bold', size: 11, color: '#FCA5A5' }
    );
    drawRtlParagraph(
      doc,
      'CivicPulse Hub منصة تنسيق مجتمعي وخدمي فقط؛ لا تقدم إرسالاً طارئاً (Dispatch) ولا أزرار اتصال وهمية ولا زمن وصول تقديري. الحالات المهددة للحياة تتطلب الاتصال فوراً بخدمات الطوارئ الرسمية المحلية، وتتوفر وحدة توجيه معلوماتي للسلامة غير متصلة بالشبكة.',
      area.right - 20,
      area.top + 42,
      area.width - 40,
      { size: 8.8, color: '#FECACA' }
    );

    const halfW = (area.width - 16) / 2;
    drawCard(doc, area.right - halfW, area.top + 112, halfW, 273, { fill: COLORS.surface });
    drawRtlLine(doc, 'نموذج تعيين الفريق وتحديث الحالة', area.right - 16, area.top + 130, {
      font: 'Bold',
      size: 10.5,
      color: COLORS.cyan,
    });
    drawRtlParagraph(
      doc,
      'يتيح اختيار البلاغ وتعيين جهة أو فريق تنظيمي (مثل: لجنة التنسيق الميداني، فريق شباب أمان الحي، وحدة الخدمات البلدية) دون تخزين أرقام هواتف شخصية، مع تحديث المرحلة وإضافة ملاحظة ميدانية موثقة.',
      area.right - 16,
      area.top + 162,
      halfW - 32,
      { size: 8.8 }
    );
    drawCard(doc, area.right - halfW + 16, area.top + 275, halfW - 32, 85, { fill: COLORS.surfaceDark });
    drawRtlLine(doc, 'تفعيل أثر مبدل الأدوار (عرض توضيحي):', area.right - 28, area.top + 290, {
      font: 'Bold',
      size: 8.5,
      color: COLORS.amber,
    });
    drawRtlParagraph(
      doc,
      'تقييد إجراءات التعيين والحذف عند معاينة دور «مواطن مُبلّغ» مع التصريح أن التبديل توضيحي بدون مصادقة خادمية.',
      area.right - 28,
      area.top + 312,
      halfW - 56,
      { size: 8 }
    );

    drawCard(doc, area.left, area.top + 112, halfW, 273, { fill: COLORS.surface });
    drawRtlLine(doc, 'السجل الزمني الموحد للاستجابة', area.left + halfW - 16, area.top + 130, {
      font: 'Bold',
      size: 10.5,
      color: COLORS.emerald,
    });

    const events = [
      'CP-2026-105 · بدء التجهيز والتوزيع المنظم — فريق الإمداد التربوي',
      'CP-2026-108 · تدقيق القوائم ومنع ازدواجية التوزيع — شبكة التكافل',
      'CP-2026-101 · توجيه فريق الصيانة لبدء المعالجة — فريق طوارئ المياه',
      'CP-2026-103 · جدولة فحص القواطع والكابلات — وحدة صيانة الإنارة',
    ];
    events.forEach((ev, idx) => {
      const y = area.top + 164 + idx * 48;
      drawCard(doc, area.left + 16, y, halfW - 32, 38, { fill: COLORS.surfaceDark });
      drawRtlLine(doc, ev, area.left + halfW - 28, y + 12, {
        font: 'Regular',
        size: 8,
        color: COLORS.textBody,
      });
    });
  }

  // =========================================================================
  // PAGE 9: Analytics, Charts & CSV/JSON Export
  // =========================================================================
  {
    const area = startSlide(
      doc,
      9,
      'واجهة 8: التقارير التحليلية وتصدير CSV و JSON',
      'رسوم بيانية محسوبة من السجل الحالي مع متوسط زمن الإغلاق'
    );

    // 4 analytics KPIs
    const aKpis = [
      { label: 'إجمالي البلاغات', val: '8', col: COLORS.text },
      { label: 'نسبة الاستجابة', val: '50%', col: COLORS.emerald },
      { label: 'متوسط زمن الإغلاق المحسوب', val: '209 ساعة', col: COLORS.cyan },
      { label: 'خيارات التصدير والطباعة', val: 'CSV · JSON · A4', col: COLORS.amber },
    ];
    const akW = (area.width - 3 * 12) / 4;
    aKpis.forEach((k, idx) => {
      const x = area.right - akW - idx * (akW + 12);
      drawCard(doc, x, area.top, akW, 74, { fill: COLORS.surface });
      drawRtlLine(doc, k.label, x + akW - 14, area.top + 14, { font: 'Regular', size: 8.2, color: COLORS.textMuted });
      drawRtlLine(doc, k.val, x + akW - 14, area.top + 38, { font: 'Bold', size: 13.5, color: k.col });
    });

    const halfW = (area.width - 16) / 2;
    drawCard(doc, area.right - halfW, area.top + 90, halfW, 295, { fill: COLORS.surface });
    drawRtlLine(doc, 'توزيع البلاغات حسب الفئة', area.right - 16, area.top + 108, {
      font: 'Bold',
      size: 10.5,
      color: COLORS.cyan,
    });

    const catBars = [
      { label: 'المياه والصرف', pct: 25, count: '2 (25%)' },
      { label: 'الإنارة والسلامة', pct: 25, count: '2 (25%)' },
      { label: 'النظافة والنفايات', pct: 13, count: '1 (13%)' },
      { label: 'التعليم والدعم المدرسي', pct: 13, count: '1 (13%)' },
      { label: 'البنية التحتية والطرق', pct: 13, count: '1 (13%)' },
      { label: 'الدعم المجتمعي والأسر', pct: 13, count: '1 (13%)' },
    ];
    catBars.forEach((c, idx) => {
      const y = area.top + 142 + idx * 38;
      drawRtlLine(doc, c.label, area.right - 16, y, { font: 'Regular', size: 8.5, color: COLORS.textBody });
      drawRtlLine(doc, c.count, area.right - halfW + 64, y, { font: 'Bold', size: 8.2, color: COLORS.cyan });
      drawProgressBar(doc, area.right - halfW + 16, y + 17, halfW - 32, 6, c.pct, COLORS.cyanSolid);
    });

    drawCard(doc, area.left, area.top + 90, halfW, 295, { fill: COLORS.surface });
    drawRtlLine(doc, 'توزيع البلاغات حسب الحالة وإمكانات التصدير', area.left + halfW - 16, area.top + 108, {
      font: 'Bold',
      size: 10.5,
      color: COLORS.emerald,
    });
    const stBars = [
      { label: 'مفتوح', pct: 25, count: '2 (25%)', col: COLORS.cyanSolid },
      { label: 'قيد التحقق', pct: 25, count: '2 (25%)', col: COLORS.amber },
      { label: 'قيد المعالجة', pct: 25, count: '2 (25%)', col: COLORS.sky },
      { label: 'مغلق', pct: 25, count: '2 (25%)', col: COLORS.emerald },
    ];
    stBars.forEach((s, idx) => {
      const y = area.top + 142 + idx * 38;
      drawRtlLine(doc, s.label, area.left + halfW - 16, y, { font: 'Regular', size: 8.5, color: COLORS.textBody });
      drawRtlLine(doc, s.count, area.left + 64, y, { font: 'Bold', size: 8.2, color: COLORS.text });
      drawProgressBar(doc, area.left + 16, y + 17, halfW - 32, 6, s.pct, s.col);
    });

    drawCard(doc, area.left + 16, area.top + 302, halfW - 32, 66, { fill: COLORS.surfaceDark });
    drawRtlParagraph(
      doc,
      'تصدير CSV بترميز UTF-8 BOM متوافق مع Excel العربي، وحماية ضد حقن الصيغ، بالإضافة لتصدير/استيراد JSON كامل للسيناريوهات وطباعة ملخص تنفيذي.',
      area.left + halfW - 28,
      area.top + 314,
      halfW - 56,
      { size: 8 }
    );
  }

  // =========================================================================
  // PAGE 10: Architecture, Prototype Transparency & Roadmap
  // =========================================================================
  {
    const area = startSlide(
      doc,
      10,
      'واجهة 9: البنية الهندسية، الشفافية، وخارطة الطريق',
      'جاهزية الإنتاج والتوسع بعد هاكتون شراع 2026'
    );

    const colW = (area.width - 28) / 3;

    // Column 1: Architecture
    drawCard(doc, area.right - colW, area.top, colW, 385, { fill: COLORS.surface, stroke: '#0E7490' });
    drawRtlLine(doc, '1. العقود والهندسة المفصولة', area.right - 16, area.top + 18, {
      font: 'Bold',
      size: 11,
      color: COLORS.cyan,
    });
    const archList = [
      '• فصل كامل لمنطق المجال والخدمات عن مكونات الواجهة (TypeScript + Tailwind + shadcn/ui).',
      '• عقد DataRepository: جاهز لاستبدال localStorage بقاعدة PostgreSQL أو Supabase.',
      '• عقد LlmClassifierAdapter: جاهز لتوصيل نماذج الذكاء الاصطناعي عبر خادم خلفي آمن.',
      '• عقد MapProviderAdapter: جاهز لتوصيل خرائط Mapbox أو Google Maps.',
      '• 9 اختبارات وحدة آلية للتحقق من التصنيف وكشف التكرار والفجوات وحجب PII.',
    ];
    let ay = area.top + 52;
    for (const item of archList) {
      ay = drawRtlParagraph(doc, item, area.right - 16, ay, colW - 32, { size: 8.6, lineHeight: 14 }) + 8;
    }

    // Column 2: Transparency & Boundaries
    drawCard(doc, area.left + colW + 14, area.top, colW, 385, { fill: COLORS.surface, stroke: COLORS.amber });
    drawRtlLine(doc, '2. شفافية وحدود النسخة التجريبية', area.left + colW * 2 + 14 - 16, area.top + 18, {
      font: 'Bold',
      size: 11,
      color: COLORS.amber,
    });
    const boundList = [
      '• البيانات الحالية نموذجية تجريبية محفوظة محلياً بالمتصفح وليست بلاغات حقيقية.',
      '• لا توجد أي مفاتيح API أو أسرار مخزنة في الواجهة الأمامية.',
      '• مبدل الأدوار توضيحي لأغراض التحكيم ولا يمثل مصادقة خادمية.',
      '• لا تستخدم المنصة innerHTML مع مدخلات المستخدم وتطبق تنقية صارمة للمدخلات.',
      '• توضح المنصة صراحة أنها ليست خدمة طوارئ أو إسعاف.',
    ];
    let by = area.top + 52;
    for (const item of boundList) {
      by = drawRtlParagraph(doc, item, area.left + colW * 2 + 14 - 16, by, colW - 32, { size: 8.6, lineHeight: 14 }) + 8;
    }

    // Column 3: Future Roadmap
    drawCard(doc, area.left, area.top, colW, 385, { fill: COLORS.surface, stroke: COLORS.emerald });
    drawRtlLine(doc, '3. خارطة الطريق المستقبلية', area.left + colW - 16, area.top + 18, {
      font: 'Bold',
      size: 11,
      color: COLORS.emerald,
    });
    const roadList = [
      '• المرحلة الأولى: ربط قاعدة بيانات PostgreSQL مع مصادقة حقيقية وسياسات وصول RBAC.',
      '• المرحلة الثانية: تفعيل الخرائط الحية بإذن المستخدم ورفع الصور عبر تخزين سحابي مجرد من بيانات الموقع.',
      '• المرحلة الثالثة: ربط مزود LLM خادمي وإطلاق إشعارات SMS وبريد معتمدة ودعم العمل دون اتصال (PWA).',
    ];
    let rdy = area.top + 52;
    for (const item of roadList) {
      rdy = drawRtlParagraph(doc, item, area.left + colW - 16, rdy, colW - 32, { size: 8.8, lineHeight: 14.5 }) + 12;
    }

    drawCard(doc, area.left + 16, area.top + 295, colW - 32, 70, { fill: COLORS.surfaceDark });
    drawCenteredRtl(doc, 'CivicPulse Hub — جاهز للعرض والتحكيم', area.left + colW / 2, area.top + 312, {
      font: 'Bold',
      size: 9.5,
      color: COLORS.cyan,
    });
    drawCenteredRtl(doc, 'هاكتون شراع 2026', area.left + colW / 2, area.top + 335, {
      font: 'Regular',
      size: 8.5,
      color: COLORS.textMuted,
    });
  }

  doc.end();

  stream.on('finish', () => {
    const sizeKb = Math.round(fs.statSync(OUTPUT_PATH).size / 1024);
    console.log(`Generated ${OUTPUT_PATH} (${sizeKb} KB)`);
  });
}

buildPdf();
