/* Recherche d'articles de La Jasette du village.
   Index local généré au déploiement, aucun service externe. */
(function () {
  'use strict';
  var entete = document.querySelector('.entete');
  var enteteInt = document.querySelector('.entete-int');
  if (!entete || !enteteInt || document.querySelector('.bouton-recherche')) { return; }

  var bouton = document.createElement('button');
  bouton.className = 'bouton-recherche';
  bouton.type = 'button';
  bouton.setAttribute('aria-expanded', 'false');
  bouton.setAttribute('aria-controls', 'panneau-recherche');
  bouton.setAttribute('aria-label', 'Rechercher un article');
  bouton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="m15.5 15.5 5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span>Rechercher</span>';
  var burger = enteteInt.querySelector('.bouton-burger');
  enteteInt.insertBefore(bouton, burger || null);

  var panneau = document.createElement('div');
  panneau.className = 'panneau-recherche';
  panneau.id = 'panneau-recherche';
  panneau.hidden = true;
  panneau.innerHTML =
    '<div class="recherche-int">' +
      '<label class="recherche-libelle" for="recherche-articles">Rechercher un article</label>' +
      '<input class="recherche-champ" id="recherche-articles" type="search" ' +
        'placeholder="Un nom, une émission, un sujet…" autocomplete="off" ' +
        'enterkeyhint="search" aria-describedby="recherche-aide">' +
      '<p class="recherche-aide" id="recherche-aide">Tape au moins deux lettres. Les accents ne sont pas nécessaires.</p>' +
      '<div class="recherche-resultats" role="listbox" aria-label="Résultats de recherche"></div>' +
    '</div>';
  entete.appendChild(panneau);

  var champ = panneau.querySelector('.recherche-champ');
  var resultats = panneau.querySelector('.recherche-resultats');
  var index = null;
  var chargement = null;

  function normaliser(texte) {
    return (texte || '').toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function chargerIndex() {
    if (index) { return Promise.resolve(index); }
    if (!chargement) {
      chargement = fetch('recherche-index.json', { credentials: 'same-origin' })
        .then(function (reponse) {
          if (!reponse.ok) { throw new Error('index'); }
          return reponse.json();
        })
        .then(function (donnees) { index = donnees; return index; });
    }
    return chargement;
  }

  function afficher(message) {
    resultats.innerHTML = '';
    var p = document.createElement('p');
    p.className = 'recherche-vide';
    p.textContent = message;
    resultats.appendChild(p);
  }

  function chercher() {
    var requete = normaliser(champ.value);
    if (requete.length < 2) {
      resultats.innerHTML = '';
      return;
    }
    afficher('Recherche…');
    chargerIndex().then(function (articles) {
      if (normaliser(champ.value) !== requete) { return; }
      var mots = requete.split(' ');
      var trouves = articles.map(function (article) {
        var titre = normaliser(article.titre);
        var texte = normaliser(article.titre + ' ' + article.description + ' ' + article.section);
        if (!mots.every(function (mot) { return texte.indexOf(mot) !== -1; })) { return null; }
        var score = titre.indexOf(requete) === 0 ? 0 : (titre.indexOf(requete) !== -1 ? 1 : 2);
        return { article: article, score: score };
      }).filter(Boolean).sort(function (a, b) {
        return a.score - b.score || (b.article.date || '').localeCompare(a.article.date || '');
      }).slice(0, 8);

      resultats.innerHTML = '';
      if (!trouves.length) {
        afficher('Aucun article trouvé pour « ' + champ.value.trim() + ' ».');
        return;
      }
      trouves.forEach(function (entree) {
        var article = entree.article;
        var lien = document.createElement('a');
        lien.className = 'recherche-resultat';
        lien.href = article.url;
        lien.setAttribute('role', 'option');
        var meta = document.createElement('span');
        meta.className = 'recherche-meta';
        meta.textContent = [article.section, article.dateAffichee].filter(Boolean).join(' · ');
        var titre = document.createElement('strong');
        titre.textContent = article.titre;
        lien.appendChild(meta);
        lien.appendChild(titre);
        resultats.appendChild(lien);
      });
    }).catch(function () {
      afficher('La recherche est momentanément indisponible.');
    });
  }

  function basculer(ouvrir) {
    panneau.hidden = !ouvrir;
    bouton.setAttribute('aria-expanded', ouvrir ? 'true' : 'false');
    bouton.setAttribute('aria-label', ouvrir ? 'Fermer la recherche' : 'Rechercher un article');
    if (ouvrir) {
      chargerIndex().catch(function () {});
      window.setTimeout(function () { champ.focus(); }, 30);
    }
  }

  var parametres = new URLSearchParams(window.location.search);
  if (parametres.has('recherche')) {
    champ.value = parametres.get('recherche') || '';
    basculer(true);
    chercher();
  }
  bouton.addEventListener('click', function () { basculer(panneau.hidden); });
  champ.addEventListener('input', chercher);
  document.addEventListener('keydown', function (evenement) {
    if (evenement.key === 'Escape' && !panneau.hidden) {
      basculer(false);
      bouton.focus();
    }
  });
})();
