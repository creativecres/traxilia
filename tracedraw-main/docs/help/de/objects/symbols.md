# Symbole

> *Maschinelle Übersetzung: Diese Seite kann hinter der englischen Fassung zurückliegen.*

Ein **Symbol** ist ein Objekt, das Sie einmal definieren und viele Male
platzieren. Jede Kopie, **Instanz** genannt, ist eine Verknüpfung mit der
Definition: Bearbeiten Sie die Definition, ändert sich jede Instanz. Symbole
halten Dateien klein und wiederholte Teile einheitlich. Sie sind im
Andockfenster [[docker.symbols]] (<kbd>Ctrl+F3</kbd>) aufgelistet.

![Das Andockfenster Symbole](../../img/objects-symbols.png)

## Ein Symbol erstellen {#create}

1. Wählen Sie die Objekte aus, aus denen das Symbol bestehen soll.
2. Klicken Sie im Andockfenster [[docker.symbols]] auf [[docker.new_symbol]],
   oder wählen Sie [[menu.object > menu.object.symbol > menu.object.symbol_new]]
   oder [[menu.object > menu.object.create > menu.object.create_symbol]].

Die Auswahl wird zur ersten Instanz des neuen Symbols.

## Instanzen platzieren {#insert}

Das Andockfenster listet die Symbole der Zeichnung auf, jedes mit der Anzahl
seiner Instanzen. Klicken Sie neben einem Symbol auf [[docker.insert]], um eine
neue Instanz zu platzieren, oder wählen Sie
[[menu.object > menu.object.symbol > menu.object.symbol_insert]]. Instanzen
lassen sich wie jedes Objekt verschieben, skalieren und drehen.

Eine Instanz, die in einer Zeichnung kopiert und in einer anderen eingefügt
wird, bringt ihr Symbol mit (und die Symbole, die sie zeigt), sodass sie dort
dieselben Objekte zeigt. Erneutes Einfügen verwendet das bereits mitgebrachte
Symbol.

## Instanzen wieder in Objekte umwandeln {#revert}

Wählen Sie Instanzen aus und klicken Sie auf [[docker.revert_to_objects]], oder
wählen Sie [[menu.object > menu.object.symbol > menu.object.symbol_revert]].
Sie werden zu gewöhnlichen Objekten, die dem Symbol nicht mehr folgen.

## Die Definition bearbeiten {#edit}

Klicken Sie im Andockfenster [[docker.symbols]] neben einem Symbol auf
[[docker.edit_symbol]]: Seine Definition öffnet sich auf der Seite als
gewöhnliche Form und lässt sich wie jedes Objekt bearbeiten. Klicken Sie
auf [[docker.finish_editing]], um sie zur neuen Definition zu machen (jede
Instanz folgt ihr), oder auf [[docker.cancel_editing]], um die Änderungen zu
verwerfen. Nur ein Symbol wird jeweils bearbeitet.

## Umbenennen, aktualisieren und löschen {#manage}

Das Andockfenster [[docker.symbols]] verwaltet jedes Symbol:

- **Umbenennen**: Klicken Sie auf den Namen des Symbols und tippen Sie einen
  neuen. Jede Instanz folgt, da sie die Definition referenziert, nicht
  ihren Namen.
- **Aktualisieren**: Wählen Sie die Instanzen des Symbols zusammen mit den
  Objekten aus, die die neue Definition bilden sollen, und klicken Sie auf
  [[docker.update_symbol]]. Die Instanzen bleiben und zeigen die neue
  Definition. Instanzen zweier verschiedener Symbole können nicht
  gleichzeitig aktualisiert werden.
- **Duplizieren** kopiert die Definition in ein neues Symbol, das eigenständig
  bearbeitet wird.
- **Variante** erstellt eine verknüpfte Kopie: Ihre Definition ist eine
  Instanz des Basissymbols, sodass jede Bearbeitung der Basis die Variante
  erreicht, während sie ihren eigenen Namen behält. Für ein anderes Aussehen
  verwenden Sie Duplizieren.
- **Eine Instanz umfärben**: Ist eine Instanz ausgewählt, übermalt das Wählen
  einer Füllung oder Kontur die ganze Instanz — die Ersetzung liegt auf der
  Instanz und folgt den Bearbeitungen der Definition. Keine Füllung zu wählen
  löscht die Ersetzung, statt nichts zu malen.
- **Regal** bewahrt die Definition im Regal als Bibliothekselement auf;
  das Platzieren in einer beliebigen Zeichnung fügt das Symbol und eine
  Instanz hinzu.
- **Ersetzen** verwandelt die ausgewählten Instanzen des Symbols in
  Instanzen eines anderen, das im Popup gewählt wird, und behält Position
  und Attribute; das alte Symbol bleibt definiert.
- **Löschen**: Klicken Sie auf [[docker.delete_symbol]]. Es funktioniert nur,
  solange keine Instanz des Symbols in der Zeichnung verbleibt; die Schaltfläche
  sagt, wie viele Instanzen es verwenden, und bleibt verfügbar, bis sie
  zurückgewandelt oder gelöscht sind. Das Löschen eines Symbols nummeriert die
  folgenden neu, sodass ihre Instanzen weiter funktionieren.

## Design-DNA {#dna}

Unter der Symbolliste bewahrt **Design-DNA** Schnappschüsse der
Designentscheidungen der Zeichnung: ihrer Palette, Farb- und Objektstile
sowie Symbole.

- **DNA erfassen** speichert die aktuellen Listen als Schnappschuss namens
  „DNA n".
- **Anwenden** ergänzt, was der Schnappschuss hat und die Zeichnung nicht:
  Palettenfarben, Stile und Symboldefinitionen. Es ändert nie das Artwork und
  dupliziert nie, was die Zeichnung schon hat, daher ist es sicher, zweimal
  anzuwenden. Symbole, die andere Symbole zeigen, kommen mit ihren Verweisen
  auf die Liste der eigenen Zeichnung umgebogen.
- **Löschen** entfernt den Schnappschuss; Rückgängig stellt ihn wieder her.

Schnappschüsse werden mit dem Dokument gespeichert, sodass eine in einer
Zeichnung erfasste DNA mit ihr exportiert und in einer anderen angewendet
werden kann.
