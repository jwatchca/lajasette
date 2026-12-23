#!/usr/bin/env python3
"""Génère partage/<article>.jpg depuis le registre articles.json.

Chaque photo vedette vit déjà dans le dépôt sous img/<nom>.svg, un fichier
texte qui contient le JPEG en base64. Ce script extrait ces octets et les
écrit en vrai JPEG, le format que Facebook lit pour og:image. Aucune
dépendance externe, seulement la bibliothèque standard.

À rouler à la racine du dépôt, là où vivent articles.json et img/.
Sort en erreur si un article du registre n'a pas son SVG ou si le contenu
extrait n'est pas un JPEG, pour ne jamais publier un partage cassé en
silence.
"""
import base64
import json
import os
import re
import sys

MOTIF = re.compile(r"data:image/jpeg;base64,([A-Za-z0-9+/=\s]+)")


def main():
    with open("articles.json", encoding="utf-8") as f:
        registre = json.load(f)
    os.makedirs("partage", exist_ok=True)
    erreurs = []
    ecrits = 0
    for article, fiche in sorted(registre.items()):
        nom_svg = fiche["photo_vedette"].rsplit(".", 1)[0] + ".svg"
        chemin_svg = os.path.join("img", nom_svg)
        if not os.path.exists(chemin_svg):
            erreurs.append("%s : %s absent" % (article, chemin_svg))
            continue
        with open(chemin_svg, encoding="utf-8") as f:
            contenu = f.read()
        m = MOTIF.search(contenu)
        if not m:
            erreurs.append("%s : aucun JPEG base64 dans %s" % (article, chemin_svg))
            continue
        octets = base64.b64decode(re.sub(r"\s+", "", m.group(1)))
        if not octets.startswith(b"\xff\xd8"):
            erreurs.append("%s : contenu extrait pas un JPEG" % article)
            continue
        destination = os.path.join("partage", article[:-len(".html")] + ".jpg")
        ancien = None
        if os.path.exists(destination):
            with open(destination, "rb") as f:
                ancien = f.read()
        if ancien != octets:
            with open(destination, "wb") as f:
                f.write(octets)
            ecrits += 1
    attendus = {a[:-len(".html")] + ".jpg" for a in registre}
    retires = 0
    for nom in os.listdir("partage"):
        if nom.endswith(".jpg") and nom not in attendus:
            os.remove(os.path.join("partage", nom))
            retires += 1
    print("Partage : %d articles au registre, %d images écrites ou mises à jour, %d orphelines retirées."
          % (len(registre), ecrits, retires))
    if erreurs:
        for e in erreurs:
            print("ERREUR", e)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
