// Configuration publique du site (aucune donnée secrète ici).
window.ZM_CONFIG = {
  supabaseUrl: "https://ebbmsxrewrceqrvrewkd.supabase.co",
  // Clé publiable : conçue pour être visible côté navigateur (la sécurité repose sur RLS).
  supabaseKey: "sb_publishable_Elb13tYTO960zLYv2cHkNw_70Bnk-FG",

  // Liens de paiement Stripe (un par plan). Laisser vide tant qu'ils ne sont pas créés.
  paymentLinks: {
    essentiel: "",
    pro: "",
    premium: ""
  },
  // Lien du portail client Stripe (gérer / résilier l'abonnement).
  billingPortal: "",

  plans: [
    { id: "essentiel", name: "Essentiel", price: 5, tagline: "Pour démarrer en ligne",
      features: ["Site vitrine jusqu'à 5 pages", "1 demande de modification / mois", "Statistiques de base", "Support sous 72 h"],
      limits: ["Pas d'emails automatiques", "Pas de visuels IA"] },
    { id: "pro", name: "Pro", price: 10, tagline: "Pour développer votre activité", featured: true,
      features: ["Jusqu'à 15 pages", "5 demandes de modification / mois", "Emails automatiques", "10 visuels IA / mois", "Statistiques détaillées", "Support sous 48 h"],
      limits: ["Pas de paiement en ligne"] },
    { id: "premium", name: "Premium", price: 20, tagline: "Tout, sans limite",
      features: ["Pages illimitées", "Demandes de modification illimitées", "Paiements en ligne & espace client", "Visuels IA illimités", "Rapport mensuel", "Support prioritaire sous 24 h"],
      limits: [] }
  ]
};
