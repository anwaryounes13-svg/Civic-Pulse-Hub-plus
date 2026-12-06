import React from 'react';
import {
  CheckCircle2,
  Compass,
  Database,
  Layers,
  Map,
  Rocket,
  ShieldCheck,
  Target,
  Users,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';

export function AboutProjectPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800/80 pb-5 space-y-2">
        <div className="text-xs font-medium text-cyan-300">
          ملف العرض والتحكيم — هاكتون شراع 2026
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          حول منصة CivicPulse Hub — رادار المبادرات والاحتياجات المحلية
        </h1>
        <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">
          منصة تنسيقية محلية باللغة العربية تهدف إلى سد الفجوة بين احتياجات الأحياء اليومية والجهات والمبادرات المجتمعية القادرة على تلبيتها، مع توثيق كامل لرحلة البلاغ من الرصد حتى الإغلاق.
        </p>
      </div>

      {/* Problem & Solution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-3">
          <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm">
            <Target className="h-4 w-4" />
            <span>المشكلة التي تعالجها المنصة</span>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            تتشتت البلاغات الخدمية والمجتمعية اليومية (نقص المياه، أعطال الإنارة، تراكم النفايات، احتياجات الأسر والطلبة) عبر مجموعات التواصل غير المنظمة، مما يؤدي إلى تكرار البلاغات، غياب ترتيب الأولويات، صعوبة مطابقة المبادرات التطوعية مع الحاجة الفعلية، وانعدام التوثيق الموحد للأثر.
          </p>
        </Card>

        <Card className="p-6 space-y-3">
          <div className="flex items-center gap-2 text-cyan-300 font-semibold text-sm">
            <Compass className="h-4 w-4" />
            <span>الحل المقترح عبر CivicPulse Hub</span>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            توفير رادار احتياجات مركزي يحوّل البلاغ النصي إلى سجل منظم: يصنف النص مبدئياً مع تفسير واضح، يكشف الازدواجية لتوحيد الجهود، يقترح مطابقة تلقائية مع الموارد والمبادرات المتوفرة في الحي نفسه، ويتتبع التنفيذ عبر سجل زمني شفاف حتى الإغلاق.
          </p>
        </Card>
      </div>

      {/* Impact, Beneficiaries, Operating Model */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
            <CheckCircle2 className="h-4 w-4" />
            <span>الأثر المتوقع</span>
          </div>
          <ul className="text-xs text-slate-300 space-y-2 leading-relaxed list-disc list-inside">
            <li>تقليص تكرار الجهود عبر كشف البلاغات المتشابهة في الحي الواحد.</li>
            <li>تسريع توجيه الموارد التطوعية والبلدية إلى المناطق الأعلى حاجة.</li>
            <li>إنتاج مؤشرات وتقارير واضحة تدعم قرار الشركاء والجهات المانحة.</li>
          </ul>
        </Card>

        <Card className="p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-cyan-300 font-semibold text-sm">
            <Users className="h-4 w-4" />
            <span>الفئات المستفيدة</span>
          </div>
          <ul className="text-xs text-slate-300 space-y-2 leading-relaxed list-disc list-inside">
            <li>سكان الأحياء ولجان التنسيق المحلية.</li>
            <li>المبادرات الشبابية والفرق التطوعية والجمعيات الأهلية.</li>
            <li>وحدات الخدمات البلدية ومنسقو التنمية المحلية.</li>
          </ul>
        </Card>

        <Card className="p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sky-300 font-semibold text-sm">
            <Layers className="h-4 w-4" />
            <span>نموذج التشغيل والحوكمة</span>
          </div>
          <ul className="text-xs text-slate-300 space-y-2 leading-relaxed list-disc list-inside">
            <li>الإبلاغ والتحليل الإرشادي كمدخل أولي.</li>
            <li>التحقق البشري من منسقي الأحياء قبل التخصيص.</li>
            <li>المطابقة مع الموارد وتوثيق التسليم والإغلاق في السجل الزمني.</li>
          </ul>
        </Card>
      </div>

      {/* Prototype Limitations & Readiness */}
      <Card>
        <CardHeader className="border-b border-slate-800/80 pb-4">
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-amber-300" />
            <span>شفافية وحدود النسخة التجريبية الحالية (لأغراض التحكيم)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-300 leading-relaxed">
          <div className="space-y-2">
            <div className="font-semibold text-white">ما يعمل حالياً بالكامل في المتصفح:</div>
            <ul className="list-disc list-inside space-y-1">
              <li>إدارة كاملة للبلاغات والمبادرات والموارد (إضافة، تعديل، تصفية، حذف، تحديث حالة).</li>
              <li>محرك محلي قابل للتفسير لتصنيف النصوص العربية وكشف الازدواجية بدون مفاتيح خارجية.</li>
              <li>محرك مطابقة الموارد والاحتياجات مع تفسير سبب كل اقتراح.</li>
              <li>تصدير CSV متوافق مع العربية وملخص قابل للطباعة.</li>
            </ul>
          </div>
          <div className="space-y-2">
            <div className="font-semibold text-white">حدود النموذج الأولي والتكاملات المؤجلة للإنتاج:</div>
            <ul className="list-disc list-inside space-y-1">
              <li>التخزين محلي في المتصفح (localStorage) — لا يوجد حفظ دائم على خادم مركزي حالياً.</li>
              <li>مبدل الأدوار في الشريط الجانبي توضيحي للعرض فقط ولا يمثل مصادقة أو حماية صلاحيات فعلية.</li>
              <li>رادار الخريطة يعتمد مخططاً قطاعياً تجريبياً دون اتصال GPS أو مفتاح خرائط مدفوع.</li>
              <li>المنصة ليست خدمة طوارئ؛ وتوضّح ذلك صراحة في قسم الاستجابة والتنسيق.</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Future Roadmap */}
      <Card>
        <CardHeader className="border-b border-slate-800/80 pb-4">
          <CardTitle className="flex items-center gap-2">
            <Rocket className="h-4 w-4 text-cyan-400" />
            <span>خارطة الطريق المستقبلية بعد الهاكتون</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-lg border border-slate-800 bg-[#081121] p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
              <Database className="h-4 w-4" />
              <span>المرحلة 1: قاعدة بيانات ومصادقة حقيقية</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              ربط واجهة DataRepository بقاعدة PostgreSQL / Supabase مع تطبيق سياسات وصول RBAC حقيقية وحماية خادمية للبيانات.
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#081121] p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-emerald-400">
              <Map className="h-4 w-4" />
              <span>المرحلة 2: خرائط جغرافية فعلية</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              استبدال المخطط التجريبي بخدمة Mapbox أو Google Maps عبر طبقة MapProviderAdapter مع طلب إذن الموقع الصريح من المستخدم.
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#081121] p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-sky-300">
              <Rocket className="h-4 w-4" />
              <span>المرحلة 3: تكامل LLM وإشعارات ميدانية</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              توصيل واجهة LlmClassifierAdapter بنموذج لغوي عبر مسار خادم آمن (Server-side Proxy) وإطلاق إشعارات SMS/بريد معتمدة للشركاء.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
