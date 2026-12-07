# Vögel lernen

Lern-Website für die 29 Vögel aus dem Bestimmungsfaltblatt. Sie ist für das Handy gebaut und funktioniert auch auf Tablet und Desktop.

- **Galerie**: Alle Vögel mit Namen. Mit „Namen verdecken“ kannst du dich selbst abfragen.
- **Karten**: Karteikarten mit Bild. Überlegen, aufdecken und angeben, ob du es wusstest. Schwache Vögel kommen öfter dran.
- **Quiz**: Es gibt drei Arten: „Bild → Name“, „Name → Bild“ und „Name eintippen“. Dazu kommt „Gemischt“. Fehler kannst du danach gezielt wiederholen.
- **Fortschritt**: Der Lernstand wird im Browser gespeichert (localStorage).
- **✓ Markiert**: Die 11 Vögel, die im Faltblatt angehakt waren, sind vorausgewählt. Die Auswahl lässt sich ändern.

Starten: `index.html` öffnen oder den Ordner auf einem beliebigen Webserver bzw. GitHub Pages ausliefern.
Es braucht keinen Build und keine Abhängigkeiten.

Die Bilder in `img/` stammen aus dem Scan des Faltblatts. Jeder Vogel wurde einzeln ausgeschnitten und die Beschriftung entfernt.
Danach wurde jedes Bild mit Real-ESRGAN (x4plus) 4× hochskaliert. Es gibt zwei Größen: `*-s.webp` für Vorschauen und `*.webp` für die große Ansicht.
