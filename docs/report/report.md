# Offtrue report: The Reading Room, a page with mistakes in it

`examples/reading-room/index.html`

**10 faults** and 6 points to consider. A fault stops someone from reading or using the page. The rest is a loss of care that you may have chosen.

Read on 23 December 2026 in Chrome 159.0.8154.113, at 1440 × 1420 and 390 × 844.

## What was measured

| | 1440 × 1420 | 390 × 844 |
| --- | --- | --- |
| Contrast | 31 texts; the lowest contrast is 2.48 | 31 texts; the lowest contrast is 2.48 |
| Type | 3 typefaces (Arial, Verdana and Georgia), 9 sizes (52, 30, 26, 19, 18, 17, 16, 13 and 11 px); body text at 16 px | 3 typefaces (Arial, Verdana and Georgia), 9 sizes (38, 30, 26, 19, 18, 17, 16, 13 and 11 px); body text at 16 px |
| Lines | no paragraph over two lines | 40 to 48 characters, most often 47 |
| Headings | 2 H1, 6 headings | 2 H1, 6 headings |
| Alignment | 3 left edges shared by three elements or more | 1 left edge shared by three elements or more |
| Blanks | 8 different blanks (4, 16, 20, 27, 32, 40, 64 and 97 px) | 8 different blanks (4, 16, 20, 27, 32, 40, 64 and 97 px) |
| Main action | “Reserve a table”, an outline | “Reserve a table”, an outline |
| Targets | 7 targets, 6 too small | 7 targets, 6 too small |
| Images | 3 images, 1 without a description | 3 images, 1 without a description |
| Weight | 95 kB in 4 requests, 95 kB before scrolling (images 90, HTML 5) | 95 kB in 4 requests, 95 kB before scrolling (images 90, HTML 5) |
| Frame | 1,425 px high | 2,468 px high |

## Screen 1440 × 1420

The numbers in the picture are those of the list.

### 1. Text in #9AA39F on #FBFAF6 has a contrast of 2.48, and needs 4.5

*Fault, contrast.* People with tired eyes, or outdoors, lose these words. Darken the text or lighten what is behind it.

- `main p.lead` “Bring a book, or borrow one of ours. The tables face the ha…”

### 2. 3 typefaces draw this page: Arial, Verdana and Georgia

*Fault, type.* Each new typeface asks the eye to start again. Keep 2 at most, and let size and weight do the rest.

- `main h1` “A quiet table by the water”

### 3. 3 texts are smaller than 12 px, down to 11 px

*Fault, type.* Many people cannot read that without zooming. Use 12 px or more.

- `article small` “Twelve seats”
- `article small` “Sixteen seats”
- `article small` “Six seats”

### 4. 4 paragraphs have lines of up to 152 characters

*Fault, lines.* Past 80, the eye loses the start of the next line. Give the text a maximum width, for example 55ch.

- `#about p` “A library is for finding a book, and a café is for finding…”
- `#about p.nudge` “Nobody will ask you to order anything. There is a kettle, t…”
- `#about p` “The room is open to everyone who can be quiet. Children are…”
- `#about p` “We close when the lamps in the harbour come on. In summer t…”

### 5. The page has 2 H1

*Fault, headings.* A page has one subject. Keep one, and turn the others into H2.

- `main h1` “A quiet table by the water”
- `#about h1` “Why a reading room”

### 6. The main button, “Reserve a table”, is only an outline

*Fault, main action.* An outline reads as the second choice. Fill it, and leave the outline to the lesser action.

- `main a.button` “Reserve a table”

### 7. 6 targets are under 24 px and too close to another, first 11 × 16 px

*Fault, targets.* A finger or an unsteady hand hits the wrong one. Give each 24 px or more, or space them out.

- `#days a` “M”
- `#days a` “T” (2 ×)
- `#days a` “W”
- `#days a` “F”
- `#days a` “S”

### 8. 1 image has no alt attribute: court.jpg

*Fault, images.* A screen reader reads the file name aloud, or nothing. Say what the image shows. If it only decorates, write alt="".

- `article img`

### 9. 1 image is described by a file name: evening.jpg

*Fault, images.* It says nothing to someone who cannot see it. Say what the image shows.

- `article img` “evening.jpg”

### 10. 9 text sizes: 52, 30, 26, 19, 18, 17, 16, 13 and 11 px

*To consider, type.* When sizes are many, none of them means anything. Keep 8 or fewer. The sizes used only once are marked.

- `main h1` “A quiet table by the water”
- `#about h1` “Why a reading room”
- `#days h2` “Choose a day”
- `main p.lead` “Bring a book, or borrow one of ours. The tables face the ha…”

### 11. Sizes too close to be told apart: 18 and 19 px; 17 and 18 px; 16 and 17 px

*To consider, type.* A difference that nobody sees looks like a mistake. Join each pair into one size.

- `header b` “The Reading Room” (2 ×)
- `article p` “Under the tree, from April.”

### 12. 1 heading skips a level: from H1 to H3

*To consider, headings.* People who move by headings think that they missed something. Go down one level at a time, and set the size in the style sheet.

- `article h3` “The court”

### 13. 1 element is a few pixels off an edge that others share

*To consider, alignment.* The first starts at 205 px, beside an edge at 200 px that 15 elements share. The eye sees it before it knows why. Put it on the edge, or clearly away from it.

- `#about p.nudge` “Nobody will ask you to order anything. There is a kettle, t…”

### 14. 1 blank differs from the others of its kind: 27 px where the usual is 16

*To consider, blanks.* An irregular rhythm looks like an accident. Give the same blank to the same pair.

- `#about p` “The room is open to everyone who can be quiet. Children are…”

### 15. 1 heading is closer to what comes before than to what follows: 20 px above and 32 px below

*To consider, blanks.* A title belongs to its text. Put more blank above a heading than below it.

- `#days h2` “Choose a day”

![Screen 1440 × 1420](1440x1420.jpg)

## Screen 390 × 844

The numbers in the picture are those of the list.

### 1. Text in #9AA39F on #FBFAF6 has a contrast of 2.48, and needs 4.5

*Fault, contrast.* People with tired eyes, or outdoors, lose these words. Darken the text or lighten what is behind it.

- `main p.lead` “Bring a book, or borrow one of ours. The tables face the ha…”

### 2. 3 typefaces draw this page: Arial, Verdana and Georgia

*Fault, type.* Each new typeface asks the eye to start again. Keep 2 at most, and let size and weight do the rest.

- `main h1` “A quiet table by the water”

### 3. 3 texts are smaller than 12 px, down to 11 px

*Fault, type.* Many people cannot read that without zooming. Use 12 px or more.

- `article small` “Twelve seats”
- `article small` “Sixteen seats”
- `article small` “Six seats”

### 4. The page has 2 H1

*Fault, headings.* A page has one subject. Keep one, and turn the others into H2.

- `main h1` “A quiet table by the water”
- `#about h1` “Why a reading room”

### 5. The main button, “Reserve a table”, is only an outline

*Fault, main action.* An outline reads as the second choice. Fill it, and leave the outline to the lesser action.

- `main a.button` “Reserve a table”

### 6. 6 targets are under 24 px and too close to another, first 11 × 16 px

*Fault, targets.* A finger or an unsteady hand hits the wrong one. Give each 24 px or more, or space them out.

- `#days a` “M”
- `#days a` “T” (2 ×)
- `#days a` “W”
- `#days a` “F”
- `#days a` “S”

### 7. 1 image has no alt attribute: court.jpg

*Fault, images.* A screen reader reads the file name aloud, or nothing. Say what the image shows. If it only decorates, write alt="".

- `article img`

### 8. 1 image is described by a file name: evening.jpg

*Fault, images.* It says nothing to someone who cannot see it. Say what the image shows.

- `article img` “evening.jpg”

### 9. The page is 50 px wider than the screen

*Fault, frame.* It slides sideways under the finger. Bring back what sticks out.

### 10. 9 text sizes: 38, 30, 26, 19, 18, 17, 16, 13 and 11 px

*To consider, type.* When sizes are many, none of them means anything. Keep 8 or fewer. The sizes used only once are marked.

- `main h1` “A quiet table by the water”
- `#about h1` “Why a reading room”
- `#days h2` “Choose a day”
- `main p.lead` “Bring a book, or borrow one of ours. The tables face the ha…”

### 11. Sizes too close to be told apart: 18 and 19 px; 17 and 18 px; 16 and 17 px

*To consider, type.* A difference that nobody sees looks like a mistake. Join each pair into one size.

- `header b` “The Reading Room” (2 ×)
- `article p` “Under the tree, from April.”

### 12. 1 heading skips a level: from H1 to H3

*To consider, headings.* People who move by headings think that they missed something. Go down one level at a time, and set the size in the style sheet.

- `article h3` “The court”

### 13. 1 element is a few pixels off an edge that others share

*To consider, alignment.* The first starts at 25 px, beside an edge at 20 px that 23 elements share. The eye sees it before it knows why. Put it on the edge, or clearly away from it.

- `#about p.nudge` “Nobody will ask you to order anything. There is a kettle, t…”

### 14. 1 blank differs from the others of its kind: 27 px where the usual is 16

*To consider, blanks.* An irregular rhythm looks like an accident. Give the same blank to the same pair.

- `#about p` “The room is open to everyone who can be quiet. Children are…”

### 15. 1 heading is closer to what comes before than to what follows: 20 px above and 32 px below

*To consider, blanks.* A title belongs to its text. Put more blank above a heading than below it.

- `#days h2` “Choose a day”

![Screen 390 × 844](390x844-1.jpg)

![Screen 390 × 844](390x844-2.jpg)

![Screen 390 × 844](390x844-3.jpg)

![Screen 390 × 844](390x844-4.jpg)

This report measures one moment of the page, without clicking. It does not see inside frames, and it cannot say whether the page is beautiful or true.
