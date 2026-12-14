# Cartes interactives de Vert

Cartes publiées sur GitHub Pages et intégrées par iframe dans les articles de [vert.eco](https://vert.eco).
Une carte par sous-dossier. Les pages ne sont pas indexées par les moteurs de recherche (`noindex`).

## data-centers

Data center en France : sites existants, projets et mobilisations.

- Page : https://vert-le-media.github.io/cartes/data-centers/
- Source : Le Nuage était sous nos pieds (carte collaborative), d'après OpenStreetMap (ODbL) pour les data center existants.
- Fichiers générés par `2026-10_data-centers/06_scripts/02_carte_interactive.py` puis copiés par `03_copier_depot_github.py` : ne pas les modifier ici.

Code d'intégration (bloc HTML personnalisé dans WordPress) :

```html
<iframe src="https://vert-le-media.github.io/cartes/data-centers/" title="Carte des data centers en France" width="100%" height="1000" style="border:0; max-width:100%;" loading="lazy"> </iframe>
<script>
/* hauteur automatique : la carte envoie sa hauteur, l'iframe s'ajuste (sans ce script : hauteur fixe de 1000 px) */
addEventListener("message", function (e) {
  if (e.origin !== "https://vert-le-media.github.io" || !e.data || e.data.type !== "vert-carte-hauteur") return;
  document.querySelectorAll("iframe").forEach(function (f) { if (f.contentWindow === e.source) f.style.height = e.data.h + "px"; });
});
</script>
```

Le script est commun à toutes les cartes de ce dépôt : une seule fois par article suffit, même avec plusieurs cartes.

## nappes

État des nappes souterraines en France métropolitaine, mois par mois (carte animée, glissière temporelle).

- Page : https://vert-le-media.github.io/cartes/nappes/
- Source : BRGM, MétéEAU Nappes (indicateur piézométrique standardisé, bulletins mensuels de situation hydrogéologique).
- Mise à jour mensuelle : `2026-11_nappes-brgm/06_scripts/01_telecharger_bsh.py`, `02_preparer_indicateurs.py`,
  puis copie par `04_copier_depot_github.py` : ne pas modifier les fichiers ici.

Code d'intégration (bloc HTML personnalisé dans WordPress ; ajouter le script de hauteur ci-dessus s'il n'est pas déjà dans l'article) :

```html
<iframe src="https://vert-le-media.github.io/cartes/nappes/" title="Carte de l'état des nappes souterraines en France" width="100%" height="1000" style="border:0; max-width:100%;" loading="lazy"> </iframe>
```

## galaxie-totalenergies

Les lobbies financés par TotalEnergies qui attaquent les réglementations sur le méthane (galaxie interactive : TotalEnergies →
région → pays du siège → associations professionnelles, taille des bulles selon la tranche de cotisation 2024).

- Page : https://vert-le-media.github.io/cartes/galaxie-totalenergies/
- Source : Analyse de Vert & DeSmog, montant des adhésions estimé sur la base de déclarations de TotalEnergies.
- Fichiers générés par `2026-11_enquete-toto/06_scripts/04_donnees_galaxie.py` (données) et copiés depuis
  `2026-11_enquete-toto/03_espace-de-travail/galaxie/` : ne pas les modifier ici.

Code d'intégration (bloc HTML personnalisé dans WordPress ; ajouter le script de hauteur ci-dessus s'il n'est pas déjà dans l'article) :

```html
<iframe src="https://vert-le-media.github.io/cartes/galaxie-totalenergies/" title="Les lobbies financés par TotalEnergies qui attaquent les réglementations sur le méthane" width="100%" height="1000" style="border:0; max-width:100%;" loading="lazy"> </iframe>
```

## jets-cop31

Jets privés arrivés à Antalya pendant la COP31 (globe interactif : un trait par jet, de l'aéroport de départ à Antalya).

- Page : https://vert-le-media.github.io/cartes/jets-cop31/
- Source : PolluterJets (The Stats Guy), d'après les signaux ADS-B d'opendata.adsb.fi.
- Fichier autonome (données, contours et logo embarqués), généré dans le projet `2026-11_cop31-jets-prives`
  (dépôt privé `vert-le-media/jets-cop31`) par `03_injecte_globe.py`, puis copié par `04_copier_depot_github.py` : ne pas le modifier ici.
- Mise à jour pendant la COP : `01_telecharge_polluterjets.py`, `02_prepare_donnees.py`, `03_injecte_globe.py`, `04_copier_depot_github.py`, puis commit + push.

Code d'intégration (bloc HTML personnalisé dans WordPress ; ajouter le script de hauteur ci-dessus s'il n'est pas déjà dans l'article) :

```html
<iframe src="https://vert-le-media.github.io/cartes/jets-cop31/" title="Globe des jets privés arrivés à Antalya pendant la COP31" width="100%" height="900" style="border:0; max-width:100%;" loading="lazy"> </iframe>
```

## coupes-rases

Les coupes rases en France métropolitaine entre 2019 et 2025 (taux de coupes rases par commune, en % de la forêt, sur fond
satellite ; en zoomant, chaque coupe avec son année et ses enjeux ; recherche de commune).

- Page : https://vert-le-media.github.io/cartes/coupes-rases/
- (communes.html, ancienne adresse de la variante par commune, redirige vers la page.)
- Sources : Canopée (CC BY-NC-ND) ; IGN (BD Forêt v2, orthophotos de la Géoplateforme chargées en direct) ; INPN (Natura 2000, parcs) ; Effis/Copernicus (zones brûlées, coupes dues aux incendies retirées).
- Fichiers générés dans le projet `2026-11_canope-coupes-rases` (dépôt privé `vert-le-media/coupes-rases`) par
  `06_donnees_carte_interactive.R`, `08_zones_erreur.R`, `10_taux_par_commune.R`, `11_contours_communes_carte.R`, `13_enjeux_coupes.R` et
  `12_tuiles_coupes.R`, puis copiés par `09_copier_depot_github.R` : ne pas les modifier ici.

Code d'intégration (bloc HTML personnalisé dans WordPress ; ajouter le script de hauteur ci-dessus s'il n'est pas déjà dans l'article) :

```html
<iframe src="https://vert-le-media.github.io/cartes/coupes-rases/" title="Carte des coupes rases en France entre 2019 et 2025" width="100%" height="950" style="border:0; max-width:100%;" loading="lazy" allow="fullscreen" allowfullscreen> </iframe>
```

## globe-texte

Globe en rotation dans la colonne de l'article, derrière un texte défilant.

- Aperçu : https://vert-le-media.github.io/cartes/globe-texte/
- Fond de carte : Natural Earth (domaine public).
- Fichiers copiés depuis `2026-11_globe-texte/04_exports/globe-texte` : ne pas les modifier ici.

Bloc HTML personnalisé (à coller directement dans l'article, pas en iframe) :

```html
<!-- Globe Vert : à coller dans un bloc « HTML personnalisé ». Remplacer seulement les textes. -->
<link rel="stylesheet" href="https://vert-le-media.github.io/cartes/globe-texte/globe.css">
<div class="vert-globe">
  <div class="vg-fond"><canvas aria-hidden="true"></canvas></div>
  <div class="vg-textes">
    <!-- Un bloc = un passage de texte devant le globe. Dupliquer ou supprimer librement. -->
    <div class="vg-passage">
      <p>Premier passage à remplacer. Ce texte monte avec le défilement et passe devant le globe, qui s’efface à l’arrière-plan.</p>
      <p>Un passage peut contenir plusieurs paragraphes, <strong>des mots en gras</strong> ou <a href="https://vert.eco">un lien</a>.</p>
    </div>
    <div class="vg-passage">
      <p>Deuxième passage à remplacer. Entre deux passages, le globe réapparaît nettement.</p>
    </div>
    <div class="vg-passage">
      <p>Dernier passage à remplacer. L’article reprend ensuite normalement.</p>
    </div>
  </div>
</div>
<script src="https://vert-le-media.github.io/cartes/globe-texte/globe.js" defer></script>
```

## outre-mer

Multicarte des 11 territoires d'outre-mer (habitants et inscrits 2022) : une carte à la fois, flèches pour passer
de l'une à l'autre, sans transition. Largeur fixe 350 px, hauteur 470 px.

- Page : https://vert-le-media.github.io/cartes/outre-mer/
- Sources : ministère de l'Intérieur (inscrits, présidentielle 2022) ; relief Copernicus DEM GLO-30 (ESA).
- Fichiers générés par `2026-12_outre-mer-sondages/06_scripts/12_multicarte-outre-mer.py` (dossier
  `04_exports/multicarte-outre-mer`) : ne pas les modifier ici.

Code d'intégration (bloc HTML personnalisé dans WordPress) :

```html
<iframe src="https://vert-le-media.github.io/cartes/outre-mer/" title="Les outre-mer, territoire par territoire" width="350" height="470" style="display:block; border:0; width:350px; max-width:100%; height:470px; margin:0 auto;" scrolling="no" loading="lazy"></iframe>
```

## 50-sites-co2

Carte des 50 sites industriels qui émettent le plus de gaz à effet de serre en France en 2025 (cercles proportionnels).

- Aperçu : https://vert-le-media.github.io/cartes/50-sites-co2/
- Source : Réseau Action Climat et France Nature Environnement, « 50 sites industriels les plus émetteurs de CO₂ de France » (rapport 2026), d'après les déclarations au marché carbone européen.
- Fichiers générés par `2026-12_50-sites-emetteurs-co2/06_scripts/09_carte_interactive_cercles.py` : ne pas les modifier ici.

Code d'intégration (bloc HTML personnalisé dans WordPress ; ajouter le script de hauteur ci-dessus s'il n'est pas déjà dans l'article) :

```html
<iframe src="https://vert-le-media.github.io/cartes/50-sites-co2/" title="Les 50 sites industriels qui émettent le plus de gaz à effet de serre en France en 2025" width="100%" height="760" style="border:0; max-width:100%;" loading="lazy"> </iframe>
```
