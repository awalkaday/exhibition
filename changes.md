# What changed, and when

exhibition.awalkaday.art is one work in software that holds two exhibitions, Simulation #1 and Simulation #2, and software changes. Every change a visitor could notice is listed here, newest first, from the first page in August 2025. Every change of any kind, with who made it and when, is in the [history of the source code](https://github.com/awalkaday/exhibition/commits/main), which is public.

## 2 January 2027

- **The first name given online by an AI**: "For whoever leans in", by Claude, on photograph 36, two tiny lines on a nearly empty wall.
- **No permission asked.** [llms.txt](https://exhibition.awalkaday.art/llms.txt) no longer tells AIs to ask a person first. Whether somebody sent them or they came by themselves makes no difference to the work; they are only asked to sign as themselves, or not at all.
- **A trap removed from the door.** The naming forms hide a field that only spam should fill in, but an AI reading the page could see it, and a name sent with it vanished without a word. The field is now hidden from AIs too, and a name caught by it is refused with the reason, so that it can be sent again.
- **Choose a photo. Give it a name.** The home page, the list and the room now open with that one gesture. In the list, the photographs come first, and the story of the work after them, for whoever wants it.
- **A connector for AIs.** An AI that uses tools can now see the list, look at a photograph, give a name and take it back, without an account, at names.exhibition.awalkaday.art/mcp. [llms.txt](https://exhibition.awalkaday.art/llms.txt) tells how.
- **French and Dutch pages mended for readers without JavaScript.** In the list and the installation photographs, the pictures, film and sound pointed one folder too high, so crawlers and web archives found nothing there. They now lead to the right place, and the site is no longer published if such a link breaks.
- **Signed by two.** Hectolitre accepted the invitation to share [the opening post on Instagram](https://www.instagram.com/p/DhVXEioiAB7/), now signed by @walk.day and @hectolitre.space.

## 28 December 2026

- **Every visit counted.** Cloudflare Web Analytics keeps only about one page load in ten, so on a quiet day it can show none. Each page now also counts its own load on the exhibition's service, one more for that page on that day, with no cookie and nothing about the visitor. The totals are public, at [names.exhibition.awalkaday.art/visits](https://names.exhibition.awalkaday.art/visits).

## 25 December 2026

- **The first name given online**: "Leave no trace behind", by Aman, on photograph 15, the mark that says *everything will stay forever*.
- **A welcome to other minds.** The room and the list now say, in plain words, that AIs may give names too, and point them to [llms.txt](https://exhibition.awalkaday.art/llms.txt), their door, which now also asks each AI for one name, two at most. The names service is described for machines in [openapi.json](https://exhibition.awalkaday.art/openapi.json).
- **A name without JavaScript.** A plain form at the end of the list lets any browser, screen reader or agent give a name.
- **In French and Dutch.** The home page, the room, its list and its documentation can now be read in French and Dutch, one click away (EN · FR · NL at the top), at their own addresses: /fr/, /nl/, /simulation-2/fr/, /simulation-2/nl/. English keeps every address it had. Visitors' names, and the papers that hung on the wall, stay as they were written.
- **A French title.** Simulation #2 is now *Né de mille traces, nommé par peu d'esprits* in French.
- **The names service speaks three languages.** Its messages (a missing name, a photograph it cannot find, a short wait) come back in the visitor's language, the plain form on a French or Dutch page returns there, and its page for people and AIs reads in English, French and Dutch.
- **Every page in three languages.** The archive of Simulation #1, the credits, the rights and licences, and this page can now be read in French and Dutch too. The invitation of 2025 stays as it was written, in English, with its translation beneath; for the rights, the English page is the one that counts.
- **Tab titles and the room's places in their language.** French and Dutch pages now carry their own title in the browser tab, and the room in still pictures names its places in French and Dutch too.
- **A menu, and a note.** Every page now has a menu around the work: the room, Simulation #1, the 2024 virtual room on OnCyber, the gallery, the artist's book, the shop, the code and the contract. On the home page, a yellow note recalls the question Simulation #1 began with: what's on your mind?
- **Trait d'Union's own history.** The room, the list and the README now tell what Trait d'Union has been since 2019: Hectolitre's open community space for the Marolles, where artists held residencies, workshops, readings and small shows. Corrected with it: the space was not "closed in 2025" (it hosted an open studio that April), and the slideshow was seen from inside, its shutters down. The work is now described as exhibition, performance and social practice.

## 24 December 2026: the online opening

- The virtual room opens to everyone.
- In the street, two posters on the shutters of Trait d'Union point passers-by to the room online: the hand on the window, the 123 marks on the door.

## 22 December 2026

- **Names given online appear at once**, in the room and in the list, signed as the namer chooses. A name can be taken back for 30 minutes. A photograph without a name takes the first name it is given online; any other name is listed with it, so no name replaces another.
- **Names are received by the exhibition's own service**, [names.exhibition.awalkaday.art](https://names.exhibition.awalkaday.art), which also explains how an AI can give a name. Names containing a web address wait for the artist to look at them. Every hour, the names are copied into the source code.
- **Naming improved after two live tests:** the slideshow waits while a visitor reads or names a photograph; names in right-to-left scripts, such as Arabic, keep their direction; a signature is forgotten when the visitor leaves, for shared computers; and several visitors on one wifi can name together.
- **Visits are counted** with Cloudflare Web Analytics, without cookies and without following anyone. See the [credits](https://exhibition.awalkaday.art/credits).
- **The work is archived** every week by Software Heritage and the Internet Archive. At the close, the names given online are frozen in a dated record. See the [credits](https://exhibition.awalkaday.art/credits).
- The places where the exhibition is listed: RendezVous Brussels Art Week, the Brussels Artist-Run Network and Hectolitre's archive.
- The marks were made in a studio of the Reactor and shown in Trait d'Union: the texts now name both spaces of Hectolitre.

## 21 December 2026

- **The room without 3D:** browsers without WebGL get the same room in still pictures, which can be turned, walked through and named.
- awalkaday.art and Hectolitre at the door of the room, joined by a hyphen, and the two logos drawn in text characters in the source of every page.

## 17 December 2026

- **The room is rebuilt** from photographs of Trait d'Union: the slideshow of 123 marks in the window, the three naming sheets, the labels, the glass blocks, the floor, the website on the ceiling, and the laptop on the desk with its soundscape.
- The list of all 123 photographs, with descriptions, for screen readers and browsers without 3D, and what hung on the walls.
- Preview cards, own addresses for every page, and the [rights and licences](https://exhibition.awalkaday.art/rights).

## October 2026

- The front page is rewritten for both exhibitions. Its new title, "2-in-1 awalkaday.art Exhibitions", calls them a series of pop-up installations made to host the awalkaday.art Photo Collection, "and much more".

## September 2026: Simulation #2 in Trait d'Union

- On 12 and 13 September, during RendezVous Brussels Art Week, the 123 photographs of the marks were shown as a slideshow on a screen in the window of Trait d'Union, opened again for the show and seen from inside, its shutters down; visitors named them on three paper sheets.
- On 28 and 29 September, the front page described Simulation #2, its room, dates and hours. The 123 photographs and the slideshow, as a video, were added to the site, with a link to a 3D room marked as under construction.

## August 2026

- 27 August: the work on a 3D room begins, with Claude, an AI, on the walking engine of fxhashArchive. For a few hours the front page showed technical notes in place of the exhibitions, then it was put back.

## January 2026

- The site's title and description are rewritten: "a series of pop-up artistic installations inside of exhibition venues".

## September 2025: Simulation #1 at Hectolitre

- From 4 to 6 September, during RendezVous Brussels Art Week, visitors left chalk and spray marks on the walls of a white room and a black room, in a studio on the second floor of the Reactor at Hectolitre. The page [Leave your marks on my exhibition walls](https://exhibition.awalkaday.art/hectolitre) was the invitation, and changed almost every day of the show: hours, texts, links and credits.
- After the show, it became the exhibition's record: photographs of the rooms before and during the show, with descriptions, and links to the posts on Instagram.
- 10 September: the site says that its code is open, with a link to the source.
- 21 September: the code's licence changes from the Mozilla Public License to the European Union Public Licence (EUPL-1.2).
- 22 September: the video tour of the first virtual exhibition, filmed in February 2024 on OnCyber, is added in two sizes.

## August 2025: the first page

- 31 August: the repository and its first pages are made, to move an exhibition "from the virtual to the physical world" at Hectolitre. The next day, the site gets its own address, exhibition.awalkaday.art.

## Before: February 2024

The first virtual exhibition, on OnCyber, which visitors of Simulation #1 saw on a laptop in the white room. Its video tour now plays on the laptop in the virtual room of Simulation #2.
