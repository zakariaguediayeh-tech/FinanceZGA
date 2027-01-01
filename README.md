# Mes Finances v3

Application web (PWA) de budget personnel. Données stockées uniquement sur l'appareil, fonctionne hors ligne, aucune dépendance.

## Écrans

- **Accueil** : solde du jour, solde prévu fin décembre, bilan du mois et de l'année (+ ou −), simulateur d'ajustement des dépenses, alertes, échéances à venir.
- **Budget** : opérations (avec recherche), enveloppes mensuelles par catégorie, opérations récurrentes. Les mois futurs sont consultables.
- **Prévisions** : deux courbes, au rythme moyen et au budget alloué, pour le compte et le total, courbe de l'épargne jusqu'à fin décembre (ou 12 mois glissants), point le plus bas, détail mois par mois.
- **Épargne** : objectifs avec versement automatique et date d'atteinte, coussin de sécurité, répartition 50/30/20, simulateur, guide.

## Comment la prévision est calculée

Solde du jour + revenus et charges récurrents + opérations datées dans le futur − dépenses courantes estimées − épargne prévue, jour par jour.

Les dépenses courantes sont la moyenne des 6 derniers mois saisis au plus, sans les récurrents ni l'exceptionnel. Elles peuvent aussi suivre les enveloppes, ou être fixées à la main par catégorie.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `style.css` | structure et apparence |
| `core.js` | calculs (dates, migration, échéances, prévision), sans accès à l'écran |
| `app.js` | écrans et saisie |
| `icons.js`, `figtree.woff2` | icônes Lucide (ISC), police Figtree (OFL) |
| `sw.js`, `manifest.json` | hors ligne et installation |

## Données

Clé `mesfinances_v3` du stockage local. Au premier lancement, les données v2 (ou v1) sont copiées vers ce format ; l'ancienne clé n'est jamais modifiée.

## Déploiement (GitHub Pages)

Déposer tous les fichiers à la racine du dépôt, puis Settings > Pages > Source : main / root.
À chaque nouvelle version, changer le nom du cache (`financezga-v3-4`) dans `sw.js`.
