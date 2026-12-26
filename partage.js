/* Bouton « Partager cet article » de La Jasette du village.
   Partage natif du téléphone quand il existe, sinon copie du lien.
   Aucun suivi, aucun service externe. */
(function () {
  'use strict';

  var boutons = document.querySelectorAll('[data-partager-article]');
  if (!boutons.length) { return; }

  var lienCanonique = document.querySelector('link[rel="canonical"]');
  var titrePage = document.querySelector('h1');
  var url = lienCanonique ? lienCanonique.href : window.location.href;
  var titre = titrePage ? titrePage.textContent.trim() : document.title;

  function annoncer(bouton, message) {
    var zone = bouton.parentNode.querySelector('.partage-retour');
    if (!zone) { return; }
    zone.textContent = message;
    zone.classList.add('visible');
    window.clearTimeout(zone._minuteur);
    zone._minuteur = window.setTimeout(function () {
      zone.classList.remove('visible');
      zone.textContent = '';
    }, 3500);
  }

  function copierAvecZoneTexte() {
    var zone = document.createElement('textarea');
    zone.value = url;
    zone.setAttribute('readonly', '');
    zone.style.position = 'fixed';
    zone.style.top = '-1000px';
    zone.style.opacity = '0';
    document.body.appendChild(zone);
    zone.select();
    zone.setSelectionRange(0, zone.value.length);
    var reussi = false;
    try {
      reussi = document.execCommand('copy');
    } catch (erreur) {
      reussi = false;
    }
    document.body.removeChild(zone);
    return reussi;
  }

  function copierLien(bouton) {
    function reussi() { annoncer(bouton, 'Lien copié'); }
    function echoue() {
      if (copierAvecZoneTexte()) {
        reussi();
      } else {
        annoncer(bouton, 'Copie impossible, copiez le lien dans la barre d’adresse');
      }
    }

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(reussi, echoue);
    } else if (copierAvecZoneTexte()) {
      reussi();
    } else {
      echoue();
    }
  }

  Array.prototype.forEach.call(boutons, function (bouton) {
    bouton.addEventListener('click', function () {
      var donnees = { title: titre, text: titre, url: url };
      var peutPartager = typeof navigator.share === 'function' &&
        (typeof navigator.canShare !== 'function' || navigator.canShare(donnees));

      if (!peutPartager) {
        copierLien(bouton);
        return;
      }

      navigator.share(donnees).catch(function (erreur) {
        /* Annuler le partage natif ne doit pas copier le lien en douce. */
        if (erreur && erreur.name === 'AbortError') { return; }
        copierLien(bouton);
      });
    });
  });
})();
