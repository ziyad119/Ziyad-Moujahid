/* =========================================================================
   ELEGANCE COIFFURE — CONFIGURATION DU SALON
   -------------------------------------------------------------------------
   ⚠️  PRIX & HORAIRES INDICATIFS : à valider avec le salon avant la mise en
   ligne. Tout se modifie ici, sans toucher au reste du code.
   ========================================================================= */
window.SALON = {
  whatsapp: '212690321216',          // numéro WhatsApp (format international sans +)
  open: 10, close: 22,               // heures d'ouverture (24h)
  closedDays: [],                    // jours fermés : 0 = dimanche … 6 = samedi
  slotStep: 30,                      // pas des créneaux (minutes)
  bookingDaysAhead: 21,              // nombre de jours réservables
  currency: 'DH',

  categories: [
    { id: 'color',  fr: 'Couleur & Blond',     ar: 'الصباغة والأشقر' },
    { id: 'care',   fr: 'Lissages & Soins',     ar: 'التمليس والعناية' },
    { id: 'style',  fr: 'Coupe & Coiffure',     ar: 'القص والتسريح' },
    { id: 'ext',    fr: 'Extensions',           ar: 'الإكستنشن' },
    { id: 'nails',  fr: 'Onglerie',             ar: 'الأظافر' },
    { id: 'beauty', fr: 'Beauté & Visage',      ar: 'التجميل والوجه' }
  ],

  // dur = durée en minutes · price = prix "à partir de" en DH · star = signature du salon
  services: [
    { id: 'diagnostic', cat: 'color', price: 0, dur: 15,
      fr: ['Diagnostic couleur offert', 'Vous hésitez ? On en parle ensemble au salon'],
      ar: ['استشارة لون مجانية', 'مترددة؟ نتحدث معاً في الصالون'] },
    { id: 'balayage',   cat: 'color', price: 600, dur: 180, star: true,
      fr: ['Balayage', 'Éclaircissement fondu, effet soleil naturel'],
      ar: ['بالاياج', 'تفتيح متدرج بلمسة شمس طبيعية'] },
    { id: 'ombre',      cat: 'color', price: 600, dur: 180,
      fr: ['Ombré Hair', 'Dégradé racines foncées vers pointes claires'],
      ar: ['أومبري', 'تدرج من الجذور الداكنة إلى الأطراف الفاتحة'] },
    { id: 'blond',      cat: 'color', price: 800, dur: 240, star: true,
      fr: ['Blond polaire / platine', 'Décoloration protégée + patine glacée'],
      ar: ['أشقر بلاتيني', 'تفتيح محمي مع توحيد اللون'] },
    { id: 'meches',     cat: 'color', price: 450, dur: 150,
      fr: ['Mèches & babylights', 'Lumière fine et lumineuse'],
      ar: ['خصلات وبيبي لايتس', 'إضاءة ناعمة ومشرقة'] },
    { id: 'coloration', cat: 'color', price: 250, dur: 90,
      fr: ['Coloration racines', 'Couverture cheveux blancs, ton sur ton'],
      ar: ['صباغة الجذور', 'تغطية الشيب بلون موحد'] },
    { id: 'patine',     cat: 'color', price: 200, dur: 45,
      fr: ['Patine / gloss', 'Neutralise le jaune, brillance miroir'],
      ar: ['باتين / غلوس', 'إزالة الاصفرار ولمعان قوي'] },

    { id: 'bresilien',  cat: 'care', price: 800, dur: 180, star: true,
      fr: ['Lissage brésilien / kératine', 'Cheveux lisses et disciplinés jusqu\'à 5 mois'],
      ar: ['تمليس برازيلي / كيراتين', 'شعر أملس لمدة تصل إلى 5 أشهر'] },
    { id: 'nanoplastie',cat: 'care', price: 900, dur: 180,
      fr: ['Nanoplastie / protéine', 'Lissage sans formol, ultra brillant'],
      ar: ['نانوبلاستي / بروتين', 'تمليس بدون فورمول ولمعان فائق'] },
    { id: 'botox',      cat: 'care', price: 500, dur: 120,
      fr: ['Botox capillaire', 'Reconstruction en profondeur'],
      ar: ['بوتوكس الشعر', 'ترميم عميق للشعر'] },
    { id: 'soin',       cat: 'care', price: 200, dur: 45,
      fr: ['Soin profond + brushing', 'Masque professionnel adapté à vos cheveux'],
      ar: ['عناية عميقة + براشينغ', 'ماسك احترافي حسب نوع شعرك'] },

    { id: 'brushing',   cat: 'style', price: 80,  dur: 45,
      fr: ['Brushing', 'Lisse, volume ou wavy — notre spécialité'],
      ar: ['براشينغ', 'أملس، حجم أو مموج — تخصصنا'] },
    { id: 'coupe',      cat: 'style', price: 150, dur: 60,
      fr: ['Coupe visagiste + brushing', 'La coupe pensée pour votre visage'],
      ar: ['قصة حسب شكل الوجه + براشينغ', 'قصة مدروسة تناسب وجهك'] },
    { id: 'wavy',       cat: 'style', price: 150, dur: 60,
      fr: ['Wavy / boucles glamour', 'Ondulations souples longue tenue'],
      ar: ['تمويج / كيرلي', 'تموجات ناعمة تدوم طويلاً'] },
    { id: 'chignon',    cat: 'style', price: 300, dur: 75,
      fr: ['Coiffure événement / chignon', 'Mariage, fiançailles, soirée'],
      ar: ['تسريحة مناسبات', 'عرس، خطوبة، سهرة'] },

    { id: 'extensions', cat: 'ext', price: 1500, dur: 240, star: true,
      fr: ['Extensions cheveux naturels', 'Pose kératine ou bandes — sur devis'],
      ar: ['إكستنشن شعر طبيعي', 'تركيب بالكيراتين أو الشرائط — حسب الطلب'] },
    { id: 'cils',       cat: 'ext', price: 250, dur: 90,
      fr: ['Extensions de cils', 'Cil à cil ou volume russe'],
      ar: ['رموش', 'رمش برمش أو فوليوم روسي'] },

    { id: 'semi',       cat: 'nails', price: 120, dur: 60,
      fr: ['Vernis semi-permanent', 'Mains, tenue 3 semaines'],
      ar: ['فيرني شبه دائم', 'لليدين، يدوم 3 أسابيع'] },
    { id: 'gel',        cat: 'nails', price: 250, dur: 90,
      fr: ['Pose gel / capsules', 'Amande, carré, coffin…'],
      ar: ['جل / كبسولات', 'لوز، مربع، كوفين…'] },
    { id: 'nailart',    cat: 'nails', price: 50,  dur: 20,
      fr: ['Nail art', 'French graphique, paillettes, motifs'],
      ar: ['نيل آرت', 'فرنش، لمعان، رسومات'] },

    { id: 'visage',     cat: 'beauty', price: 250, dur: 60,
      fr: ['Soin du visage', 'Nettoyage, gommage, hydratation'],
      ar: ['عناية بالوجه', 'تنظيف، تقشير، ترطيب'] },
    { id: 'makeup',     cat: 'beauty', price: 300, dur: 60,
      fr: ['Maquillage', 'Jour, soirée ou mariée'],
      ar: ['ماكياج', 'نهاري، سهرة أو عروس'] },
    { id: 'sourcils',   cat: 'beauty', price: 40,  dur: 15,
      fr: ['Épilation sourcils', 'Restructuration au fil ou à la cire'],
      ar: ['تحديد الحواجب', 'بالخيط أو الشمع'] }
  ]
};
