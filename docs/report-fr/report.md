# Rapport d’Offtrue : The Reading Room, a page with mistakes in it

`examples/reading-room/index.html`

**10 fautes** et 6 points à considérer. Une faute empêche quelqu’un de lire ou d’employer la page. Le reste est un manque de soin, que l’on peut avoir choisi.

Lu le 23 décembre 2026 dans Chrome 159.0.8154.113, en 1440 × 1420 et 390 × 844.

## Ce qui a été mesuré

| | 1440 × 1420 | 390 × 844 |
| --- | --- | --- |
| Contraste | 31 textes ; le contraste le plus faible est de 2,48 | 31 textes ; le contraste le plus faible est de 2,48 |
| Caractères | 3 familles (Arial, Verdana et Georgia), 9 tailles (52, 30, 26, 19, 18, 17, 16, 13 et 11 px) ; texte courant de 16 px | 3 familles (Arial, Verdana et Georgia), 9 tailles (38, 30, 26, 19, 18, 17, 16, 13 et 11 px) ; texte courant de 16 px |
| Lignes | aucun paragraphe de plus de deux lignes | de 40 à 48 signes, le plus souvent 47 |
| Titres | 2 H1, 6 titres | 2 H1, 6 titres |
| Alignements | 3 bords gauches que partagent trois éléments ou plus | 1 bord gauche que partagent trois éléments ou plus |
| Blancs | 8 blancs différents (4, 16, 20, 27, 32, 40, 64 et 97 px) | 8 blancs différents (4, 16, 20, 27, 32, 40, 64 et 97 px) |
| Action principale | « Reserve a table », simple contour | « Reserve a table », simple contour |
| Cibles | 7 cibles, 6 trop petites | 7 cibles, 6 trop petites |
| Images | 3 images, 1 sans description | 3 images, 1 sans description |
| Poids | 95 ko en 4 requêtes, dont 95 ko avant le défilement (images 90, HTML 5) | 95 ko en 4 requêtes, dont 95 ko avant le défilement (images 90, HTML 5) |
| Cadre | 1 425 px de haut | 2 468 px de haut |

## Écran 1440 × 1420

Les numéros de l’image sont ceux de la liste.

### 1. Le texte #9AA39F sur #FBFAF6 a un contraste de 2,48 ; il en faut 4,5

*Faute, contraste.* Un œil fatigué, ou dehors, perd ces mots. Foncer le texte, ou éclaircir ce qui est derrière.

- `main p.lead` « Bring a book, or borrow one of ours. The tables face the ha… »

### 2. 3 familles de caractères dessinent la page : Arial, Verdana et Georgia

*Faute, caractères.* Chaque famille nouvelle oblige l’œil à recommencer. En garder 2 au plus ; la taille et la graisse font le reste.

- `main h1` « A quiet table by the water »

### 3. 3 textes sont sous 12 px, jusqu’à 11 px

*Faute, caractères.* Beaucoup ne peuvent le lire sans agrandir. Composer en 12 px au moins.

- `article small` « Twelve seats »
- `article small` « Sixteen seats »
- `article small` « Six seats »

### 4. 4 paragraphes ont des lignes qui vont jusqu’à 152 signes

*Faute, lignes.* Passé 80 signes, l’œil perd le début de la ligne suivante. Donner au texte une largeur maximale, 55ch par exemple.

- `#about p` « A library is for finding a book, and a café is for finding… »
- `#about p.nudge` « Nobody will ask you to order anything. There is a kettle, t… »
- `#about p` « The room is open to everyone who can be quiet. Children are… »
- `#about p` « We close when the lamps in the harbour come on. In summer t… »

### 5. La page a 2 H1

*Faute, titres.* Une page a un seul sujet. En garder un et faire des autres des H2.

- `main h1` « A quiet table by the water »
- `#about h1` « Why a reading room »

### 6. Le bouton principal, « Reserve a table », n’est qu’un contour

*Faute, action principale.* Un contour se lit comme le second choix. Le remplir et laisser le contour à l’action secondaire.

- `main a.button` « Reserve a table »

### 7. 6 cibles sont sous 24 px et trop près d’une autre, la première de 11 × 16 px

*Faute, cibles.* Un doigt, ou une main qui tremble, touche la mauvaise. Donner 24 px au moins à chacune, ou les écarter.

- `#days a` « M »
- `#days a` « T » (2 ×)
- `#days a` « W »
- `#days a` « F »
- `#days a` « S »

### 8. 1 image n’a pas d’attribut alt : court.jpg

*Faute, images.* Un lecteur d’écran lit le nom du fichier, ou rien. Dire ce que montre l’image. Si elle ne fait que décorer, écrire alt="".

- `article img`

### 9. 1 image est décrite par un nom de fichier : evening.jpg

*Faute, images.* Il ne dit rien à qui ne voit pas l’image. Dire ce que montre l’image.

- `article img` « evening.jpg »

### 10. 9 tailles de texte : 52, 30, 26, 19, 18, 17, 16, 13 et 11 px

*À considérer, caractères.* Quand les tailles sont nombreuses, aucune ne veut plus rien dire. En garder 8 au plus. Celles qui ne servent qu’une fois sont marquées.

- `main h1` « A quiet table by the water »
- `#about h1` « Why a reading room »
- `#days h2` « Choose a day »
- `main p.lead` « Bring a book, or borrow one of ours. The tables face the ha… »

### 11. Des tailles trop proches pour se distinguer : 18 et 19 px ; 17 et 18 px ; 16 et 17 px

*À considérer, caractères.* Une différence que personne ne voit ressemble à une erreur. Fondre chaque paire en une seule taille.

- `header b` « The Reading Room » (2 ×)
- `article p` « Under the tree, from April. »

### 12. 1 titre saute un rang : de H1 à H3

*À considérer, titres.* Qui se déplace de titre en titre croit avoir manqué quelque chose. Descendre d’un rang à la fois et régler la taille dans la feuille de style.

- `article h3` « The court »

### 13. 1 élément est à quelques pixels d’un bord que d’autres partagent

*À considérer, alignements.* Le premier commence à 205 px, à côté d’un bord à 200 px que partagent 15 éléments. L’œil le voit avant de savoir pourquoi. Le mettre sur le bord, ou franchement ailleurs.

- `#about p.nudge` « Nobody will ask you to order anything. There is a kettle, t… »

### 14. 1 blanc diffère de ceux de même espèce : 27 px quand l’usage est de 16

*À considérer, blancs.* Un rythme irrégulier ressemble à un accident. Donner le même blanc à la même paire.

- `#about p` « The room is open to everyone who can be quiet. Children are… »

### 15. 1 titre est plus proche de ce qui précède que de ce qui suit : 20 px au-dessus et 32 px au-dessous

*À considérer, blancs.* Un titre appartient à son texte. Laisser plus de blanc au-dessus d’un titre qu’au-dessous.

- `#days h2` « Choose a day »

![Écran 1440 × 1420](1440x1420.jpg)

## Écran 390 × 844

Les numéros de l’image sont ceux de la liste.

### 1. Le texte #9AA39F sur #FBFAF6 a un contraste de 2,48 ; il en faut 4,5

*Faute, contraste.* Un œil fatigué, ou dehors, perd ces mots. Foncer le texte, ou éclaircir ce qui est derrière.

- `main p.lead` « Bring a book, or borrow one of ours. The tables face the ha… »

### 2. 3 familles de caractères dessinent la page : Arial, Verdana et Georgia

*Faute, caractères.* Chaque famille nouvelle oblige l’œil à recommencer. En garder 2 au plus ; la taille et la graisse font le reste.

- `main h1` « A quiet table by the water »

### 3. 3 textes sont sous 12 px, jusqu’à 11 px

*Faute, caractères.* Beaucoup ne peuvent le lire sans agrandir. Composer en 12 px au moins.

- `article small` « Twelve seats »
- `article small` « Sixteen seats »
- `article small` « Six seats »

### 4. La page a 2 H1

*Faute, titres.* Une page a un seul sujet. En garder un et faire des autres des H2.

- `main h1` « A quiet table by the water »
- `#about h1` « Why a reading room »

### 5. Le bouton principal, « Reserve a table », n’est qu’un contour

*Faute, action principale.* Un contour se lit comme le second choix. Le remplir et laisser le contour à l’action secondaire.

- `main a.button` « Reserve a table »

### 6. 6 cibles sont sous 24 px et trop près d’une autre, la première de 11 × 16 px

*Faute, cibles.* Un doigt, ou une main qui tremble, touche la mauvaise. Donner 24 px au moins à chacune, ou les écarter.

- `#days a` « M »
- `#days a` « T » (2 ×)
- `#days a` « W »
- `#days a` « F »
- `#days a` « S »

### 7. 1 image n’a pas d’attribut alt : court.jpg

*Faute, images.* Un lecteur d’écran lit le nom du fichier, ou rien. Dire ce que montre l’image. Si elle ne fait que décorer, écrire alt="".

- `article img`

### 8. 1 image est décrite par un nom de fichier : evening.jpg

*Faute, images.* Il ne dit rien à qui ne voit pas l’image. Dire ce que montre l’image.

- `article img` « evening.jpg »

### 9. La page dépasse l’écran de 50 px en largeur

*Faute, cadre.* Elle glisse de côté sous le doigt. Ramener ce qui dépasse.

### 10. 9 tailles de texte : 38, 30, 26, 19, 18, 17, 16, 13 et 11 px

*À considérer, caractères.* Quand les tailles sont nombreuses, aucune ne veut plus rien dire. En garder 8 au plus. Celles qui ne servent qu’une fois sont marquées.

- `main h1` « A quiet table by the water »
- `#about h1` « Why a reading room »
- `#days h2` « Choose a day »
- `main p.lead` « Bring a book, or borrow one of ours. The tables face the ha… »

### 11. Des tailles trop proches pour se distinguer : 18 et 19 px ; 17 et 18 px ; 16 et 17 px

*À considérer, caractères.* Une différence que personne ne voit ressemble à une erreur. Fondre chaque paire en une seule taille.

- `header b` « The Reading Room » (2 ×)
- `article p` « Under the tree, from April. »

### 12. 1 titre saute un rang : de H1 à H3

*À considérer, titres.* Qui se déplace de titre en titre croit avoir manqué quelque chose. Descendre d’un rang à la fois et régler la taille dans la feuille de style.

- `article h3` « The court »

### 13. 1 élément est à quelques pixels d’un bord que d’autres partagent

*À considérer, alignements.* Le premier commence à 25 px, à côté d’un bord à 20 px que partagent 23 éléments. L’œil le voit avant de savoir pourquoi. Le mettre sur le bord, ou franchement ailleurs.

- `#about p.nudge` « Nobody will ask you to order anything. There is a kettle, t… »

### 14. 1 blanc diffère de ceux de même espèce : 27 px quand l’usage est de 16

*À considérer, blancs.* Un rythme irrégulier ressemble à un accident. Donner le même blanc à la même paire.

- `#about p` « The room is open to everyone who can be quiet. Children are… »

### 15. 1 titre est plus proche de ce qui précède que de ce qui suit : 20 px au-dessus et 32 px au-dessous

*À considérer, blancs.* Un titre appartient à son texte. Laisser plus de blanc au-dessus d’un titre qu’au-dessous.

- `#days h2` « Choose a day »

![Écran 390 × 844](390x844-1.jpg)

![Écran 390 × 844](390x844-2.jpg)

![Écran 390 × 844](390x844-3.jpg)

![Écran 390 × 844](390x844-4.jpg)

Ce rapport mesure un moment de la page, sans cliquer. Il ne voit pas dans les cadres et ne peut dire si la page est belle ni si elle dit vrai.
