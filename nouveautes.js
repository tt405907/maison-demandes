// Ce qui a changé dans l'appli, version par version (la plus récente en premier). Affiché dans l'appli famille :
// un bandeau « Quoi de neuf ? » une fois par appareil, puis l'historique dans ⚙️ Plus.
// images : avant → après. avant = ancienne image (images/avant/…) ou un emoji (produit qui n'avait pas de photo).
// id : le produit du catalogue, pour afficher où le trouver (rubrique et groupe, ou « tuile à part »).
// nouveaux : produits ajoutés au catalogue, montrés avec leur photo.
const NOUVEAUTES = [
  {
    version: 'V0.5', date: '2026-12-25',
    titre: { fr: 'Des images plus fidèles', en: 'More faithful pictures' },
    points: [
      { fr: 'Courses et « pour plus tard » : une seule notification, 10 minutes après son dernier ajout. S\'il retire un produit entre-temps, il n\'est pas annoncé.', en: 'Shopping and "for later": one single notification, 10 minutes after his last addition. Anything he removes in the meantime is left out.' },
      { fr: 'Retirer un produit ne prévient plus personne.', en: 'Removing an item no longer notifies anyone.' },
      { fr: 'Un besoin annulé : « Annulé » remplace la notification au lieu de s\'ajouter.', en: 'A cancelled need: "Cancelled" replaces the notification instead of adding a new one.' },
      { fr: 'Nouveaux choix : glaces Magnum, saucisses, pains de mie, savons.', en: 'New choices: Magnum ice creams, sausages, sliced breads, soaps.' },
    ],
    images: [
      { id: 'cuisses-poulet', fr: 'Cuisses de poulet', en: 'Chicken legs', avant: 'images/avant/cuisses-poulet.jpg', apres: 'images/cuisses-poulet.jpg' },
      { id: 'blancs-poulet', fr: 'Blancs de poulet', en: 'Chicken breasts', avant: 'images/avant/blancs-poulet.jpg', apres: 'images/blancs-poulet.jpg' },
      { id: 'hache-5', fr: 'Viande hachée 5 %', en: 'Mince 5 % fat', avant: 'images/avant/hache-5.jpg', apres: 'images/hache-5.jpg' },
      { id: 'sauce-frites', fr: 'Sauce pommes frites', en: 'Chip sauce', avant: 'images/avant/sauce-frites.jpg', apres: 'images/sauce-frites.jpg' },
      { id: 'dentifrice', fr: 'Dentifrice', en: 'Toothpaste', avant: 'images/avant/dentifrice.jpg', apres: 'images/dentifrice.jpg' },
      { id: 'glace', fr: 'Glace vanille', en: 'Vanilla ice cream', avant: 'images/avant/glace.jpg', apres: 'images/glace.jpg' },
      { id: 'sprite', fr: 'Sprite', en: 'Sprite', avant: 'images/avant/sprite.jpg', apres: 'images/sprite.jpg' },
      { id: 'bonbonne-achat', fr: 'Bonbonne d\'eau', en: 'Water bottle', avant: 'images/avant/bonbonne.jpg', apres: 'images/bonbonne.jpg' },
      { id: 'lait-entier', fr: 'Lait entier', en: 'Whole milk', avant: '🥛', apres: 'images/lait-entier.jpg' },
      { id: 'ribs', fr: 'Travers de porc', en: 'Pork ribs', avant: '🍖', apres: 'images/ribs.jpg' },
      { id: 'saucisses', fr: 'Saucisses de Toulouse', en: 'Toulouse sausages', avant: '🌭', apres: 'images/saucisses.jpg' },
      { id: 'cotelettes-agneau', fr: 'Côtelettes d\'agneau', en: 'Lamb chops', avant: '🥩', apres: 'images/cotelettes-agneau.jpg' },
      { id: 'frites-surgelees', fr: 'Frites surgelées', en: 'Frozen chips', avant: '🍟', apres: 'images/frites-surgelees.jpg' },
    ],
    nouveaux: ['magnum-classic', 'magnum-white', 'magnum-amande', 'magnum-caramel', 'saucisses-anglaises', 'chipolatas', 'francfort',
      'sandwich-blanc', 'pain-mie-blanc', 'sandwich-complet', 'savon-liquide'],
  },
];
