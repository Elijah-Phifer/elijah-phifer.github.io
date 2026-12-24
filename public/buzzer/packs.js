// Ready-made lists for the prepared games. Hosts can add to or hide any of these from the Lists tab.
"use strict";
// Song association: word : a song that works (shown only to the host until the round ends)
const W_ = { 100: `Love:Crazy in Love|Baby:Santa Baby|Night:Silent Night|Heart:My Heart Will Go On|Dance:I Wanna Dance with Somebody|Girl:My Girl|Christmas:Last Christmas|Star:Twinkle, Twinkle, Little Star|Rain:Purple Rain|Happy:Happy|Sun:Here Comes the Sun|Time:Time After Time|Home:Sweet Home Alabama|World:What a Wonderful World|Party:Party in the U.S.A.|Snow:Let It Snow|Man:Man in the Mirror|Dream:Teenage Dream|Fire:Ring of Fire|Kiss:Kiss from a Rose|Eyes:Can't Take My Eyes Off You|Life:It's My Life|Boy:The Boy Is Mine|Crazy:Crazy|Bells:Jingle Bells|Money:Money, Money, Money|Friend:You've Got a Friend in Me|Beautiful:Beautiful`,
200: `Moon:Fly Me to the Moon|Road:Old Town Road|River:Cry Me a River|Angel:Angel|Street:Dancing in the Street|Blue:Blue (Da Ba Dee)|Summer:Summer Nights|Fly:Fly Away|Cry:Big Girls Don't Cry|Sweet:Sweet Caroline|Radio:Radio Ga Ga|Queen:Dancing Queen|Friday:Friday I'm in Love|Red:99 Red Balloons|Smile:Smile|Rock:We Will Rock You|Train:Midnight Train to Georgia|Water:Bridge over Troubled Water|Wind:Blowin' in the Wind|Tree:Rockin' Around the Christmas Tree|Dog:Hound Dog|Call:Call Me Maybe|Mirror:Man in the Mirror|Diamonds:Diamonds|Rose:Every Rose Has Its Thorn|Tonight:Can You Feel the Love Tonight|Sunshine:Ain't No Sunshine|Santa:Santa Tell Me|Shake:Shake It Off|Magic:Do You Believe in Magic|Gold:Heart of Gold|Stop:Stop! In the Name of Love|Monday:Manic Monday|White:White Christmas`,
300: `Umbrella:Umbrella|Ocean:Ocean Eyes|Hotel:Hotel California|Bridge:Under the Bridge|Paper:Paper Planes|Thunder:Thunder|Window:(How Much Is) That Doggie in the Window?|Candle:Candle in the Wind|Cowboy:Should've Been a Cowboy|Mountain:Ain't No Mountain High Enough|Shoes:Blue Suede Shoes|Winter:Winter Wonderland|Bicycle:Bicycle Race|Sugar:Sugar, Sugar|Lemon:Lemon Tree|Garden:Octopus's Garden|Photograph:Photograph|Banana:Banana Boat Song (Day-O)|Bird:Free Bird|Castle:Castle on the Hill|Car:Fast Car|Zombie:Zombie|Ticket:Ticket to Ride|Reindeer:Rudolph the Red-Nosed Reindeer|Chain:The Chain|Vacation:Vacation|Letter:The Letter|Paradise:Paradise City|Drummer:The Little Drummer Boy|Silver:Silver Bells`,
500: `Elevator:Love in an Elevator|Chandelier:Chandelier|Jukebox:Jukebox Hero|Submarine:Yellow Submarine|Laundry:Dirty Laundry|Tambourine:Mr. Tambourine Man|Velvet:Black Velvet|Alligator:See You Later, Alligator|Chameleon:Karma Chameleon|Hippopotamus:I Want a Hippopotamus for Christmas|Frankincense:We Three Kings (in the lyrics)|Partridge:The Twelve Days of Christmas (in the lyrics)|Chestnuts:The Christmas Song (in the lyrics)|Calendar:Calendar Girl|Rhinestone:Rhinestone Cowboy|Rhapsody:Bohemian Rhapsody|Sledgehammer:Sledgehammer|Lollipop:Lollipop|Mambo:Mambo No. 5|Kryptonite:Kryptonite|Barbie:Barbie Girl|Pirate:Yo Ho (A Pirate's Life for Me)|Gambler:The Gambler|Sheriff:I Shot the Sheriff|Hurricane:Rock You Like a Hurricane|Marshmallow:A Marshmallow World` };
const slug = (s) => String(s).toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "").slice(0, 24);
const WORDS = Object.entries(W_).flatMap(([pts, l]) => l.split("|").map((x) => { const i = x.indexOf(":"); return { id: "w" + slug(x.slice(0, i)), w: x.slice(0, i), eg: x.slice(i + 1), pts: +pts }; }));
const LEVELS = ["Mixed", "Easy", "Medium", "Hard", "Expert"], levelOf = (p) => p <= 100 ? 1 : p <= 200 ? 2 : p <= 300 ? 3 : 4;

// Guess the Christmas song: YouTube id | title | artist | other answers that count
const SONGS = `aAkMkVFwAoo|All I Want for Christmas Is You|Mariah Carey|all i want for christmas
E8gmARGvPlI|Last Christmas|Wham!|last christmas i gave you my heart
TFsZy9t-qDc|Rockin' Around the Christmas Tree|Brenda Lee|rocking around the christmas tree
Rnil5LyK_B0|Let It Snow! Let It Snow! Let It Snow!|Dean Martin|let it snow
HTCFi4l3nkY|Santa Baby|Eartha Kitt|
nP4i6HchzZ4|Santa Claus Is Coming to Town|The Crystals|santas coming to town
LtvYL95cuVA|Here Comes Santa Claus|Doris Day|right down santa claus lane
bG6EXygj70w|Somewhere in My Memory|John Williams, from Home Alone|home alone;home alone theme
iNDbVtkPqXc|The Night Before Christmas Song|Gene Autry|the night before christmas;twas the night before christmas
GQGKoOoi1_o|Frosty the Snowman|Jimmy Durante|frosty
vf4ZXBzbAio|Christmas (Baby Please Come Home)|Darlene Love|baby please come home;christmas
N8NcQzMQN_U|Feliz Navidad|José Feliciano|i wanna wish you a merry christmas
17vAzrb_8vM|Rudolph the Red-Nosed Reindeer|Gene Autry|rudolph
Wi4sYuhpeEw|What Christmas Means to Me|Stevie Wonder|
XZTzai1H9DM|Sleigh Ride|The Ronettes|
e_AMTbO50vU|A Holly Jolly Christmas|Burl Ives|have a holly jolly christmas
cbZTfrhcamA|It's the Most Wonderful Time of the Year|Andy Williams|most wonderful time;the most wonderful time of the year
UwY0VjJUzXQ|Baby, It's Cold Outside|Dean Martin|its cold outside
wKhRnZZ0cJI|The Christmas Song|Nat King Cole|chestnuts roasting on an open fire;merry christmas to you;chestnuts
3Hj3U18FHgQ|You're a Mean One, Mr. Grinch|Thurl Ravenscroft|the grinch;mr grinch;the grinch song
4PzetPqepXA|Christmas Time Is Here|Vince Guaraldi Trio|charlie brown christmas
O89sPooBhyE|I Saw Mommy Kissing Santa Claus|The Jackson 5|mommy kissing santa claus
MgIwLeASnkw|Grandma Got Run Over by a Reindeer|Elmo & Patsy|
t_xq3Bj_tas|White Christmas|Bing Crosby|im dreaming of a white christmas
ZnDmmiiFSUU|Jingle Bell Rock|Bobby Helms|
4vshk1tq-Ag|I Want a Hippopotamus for Christmas|Gayla Peevey|hippopotamus for christmas;the hippo song;i want a hippo for christmas
oZUM3MFOQ2Q|A Marshmallow World|Darlene Love|marshmallow world in the winter
FezVApPddqU|Mele Kalikimaka|Bing Crosby & The Andrews Sisters|mele kalikimaka is the thing to say
LLiRxOpKWcg|Jingle Bells|Michael Bublé|
NT8pIpzDX0g|(There's No Place Like) Home for the Holidays|Perry Como|home for the holidays;theres no place like home for the holidays
0yhI35F2NB0|I'll Be Home for Christmas|Michael Bublé|
0bhsXykXxfg|It's Beginning to Look a Lot Like Christmas|Michael Bublé|beginning to look a lot like christmas
NJxR3pTBBH0|Silver Bells|Johnny Mathis|
lD1fa8KJHdY|Winter Wonderland|Tony Bennett|walking in a winter wonderland
-tJtsKngXJU|Have Yourself a Merry Little Christmas|Frank Sinatra|merry little christmas
ag4_Z6DsTsc|The Little Drummer Boy|The Harry Simeone Chorale|drummer boy;pa rum pum pum pum
FhTnDaEmA5k|Do You Hear What I Hear?|Bing Crosby|
K-08ZpObZGk|Dance of the Sugar Plum Fairy|Tchaikovsky, from The Nutcracker|sugar plum fairy;the nutcracker;nutcracker
GI0yFJj_vHg|Carol of the Bells|John Williams, from Home Alone|
hJw-ey1DPRA|O Holy Night|Josh Groban|
jgAZVgfUxcg|Joy to the World|Nat King Cole|
BwIv0xTDlcY|The Twelve Days of Christmas|The Ray Conniff Singers|12 days of christmas
nlR0MkrRklg|Santa Tell Me|Ariana Grande|santa tell me if youre really there
YfF10ow4YEo|Underneath the Tree|Kelly Clarkson|
LUjn3RpkcKY|Mistletoe|Justin Bieber|under the mistletoe
yN4Uu0OlmTg|Happy Xmas (War Is Over)|John Lennon & Yoko Ono|war is over;so this is christmas;happy christmas
bjQzJAKxTrE|Do They Know It's Christmas?|Band Aid|feed the world
MHioIlbnS_A|Christmas Eve / Sarajevo 12/24|Trans-Siberian Orchestra|carol of the bells;trans siberian orchestra;christmas eve sarajevo
OR07r0ZMFb8|Christmas in Hollis|Run-DMC|
ZeyHl1tQeaQ|Merry Christmas Everyone|Shakin' Stevens|snow is falling`.split("\n").map((l) => { const [yt, title, by, alt] = l.split("|"); return { id: "s" + yt, yt, title, by, alt: alt ? alt.split(";") : [] }; });

// Do you know your partner? $ is swapped for "your partner" / "you" forms:  guesser's version | partner's version
const PARTNER = `What's your partner's favorite Christmas song?|What's your favorite Christmas song?
What's your partner's favorite Christmas movie?|What's your favorite Christmas movie?
What's the best gift your partner ever got?|What's the best gift you ever got?
What's your partner's favorite holiday food?|What's your favorite holiday food?
What does your partner secretly want for Christmas this year?|What do you secretly want for Christmas this year?
What's your partner's favorite holiday tradition?|What's your favorite holiday tradition?
Which holiday chore does your partner hate most?|Which holiday chore do you hate most?
Real tree, fake tree or no tree: what would your partner pick?|Real tree, fake tree or no tree: what would you pick?
Does your partner open gifts on Christmas Eve or Christmas morning, if they get to choose?|Christmas Eve or Christmas morning: when would you open gifts?
Which reindeer name would your partner give a pet?|Which reindeer name would you give a pet?
What's your partner's favorite color?|What's your favorite color?
What's your partner's go-to karaoke song?|What's your go-to karaoke song?
What would your partner order at your favorite restaurant?|What would you order at your partner's and your favorite restaurant?
What's your partner's favorite pizza topping?|What's your favorite pizza topping?
What's your partner's biggest pet peeve?|What's your biggest pet peeve?
What's your partner's biggest fear?|What's your biggest fear?
Where would your partner go on a dream vacation?|Where would you go on a dream vacation?
What's your partner's favorite season?|What's your favorite season?
What was your partner's first job?|What was your first job?
What was your partner's favorite subject in school?|What was your favorite subject in school?
What's your partner's favorite snack?|What's your favorite snack?
What's your partner's comfort TV show?|What's your comfort TV show?
Who is your partner's celebrity crush?|Who is your celebrity crush?
What superpower would your partner choose?|What superpower would you choose?
What's your partner's most used emoji?|What's your most used emoji?
What would your partner buy first with a million dollars?|What would you buy first with a million dollars?
What animal is your partner most like?|What animal are you most like?
What's your partner's favorite dessert?|What's your favorite dessert?
What's your partner's hidden talent?|What's your hidden talent?
What time does your partner like to wake up on a day off?|What time do you like to wake up on a day off?
What's your partner's favorite drink?|What's your favorite drink?
What's one thing your partner can't leave the house without?|What's one thing you can't leave the house without?
Which of your partner's friends or relatives makes them laugh the most?|Which friend or relative makes you laugh the most?
What's your partner's favorite thing to cook?|What's your favorite thing to cook?
What did your partner want to be as a kid?|What did you want to be as a kid?
What's your partner's favorite board or card game?|What's your favorite board or card game?
What's the most your partner would dare to eat of fruitcake: none, a bite, a slice or the whole thing?|How much fruitcake would you eat: none, a bite, a slice or the whole thing?
Who said "I like you" first?|Who said "I like you" first?
Where did your partner and you first meet?|Where did you and your partner first meet?
What song does your partner play too often?|What song do you play too often?`.split("\n").map((l, i) => { const [q, s] = l.split("|"); return { id: "p" + i + slug(q).slice(0, 12), q, s }; });

// ---- close-enough matching for typed song titles
const NUM = { 1: "one", 2: "two", 3: "three", 5: "five", 8: "eight", 12: "twelve", 24: "twenty four" };
const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'\u2019]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").replace(/\b\d+\b/g, (n) => NUM[n] || n)
  .replace(/\b(xmas|chrismas|christmass|cristmas|crismas|chirstmas)\b/g, "christmas").replace(/\bin\b(?=[^ ])/g, "in").replace(/(\w{3,})in\b/g, "$1ing").replace(/\b(a|an|the)\b/g, " ").replace(/\s+/g, " ").trim();
function lev(a, b) { if (a === b) return 0; let p = Array.from({ length: b.length + 1 }, (_, i) => i), q, q0; let pp = null; for (let i = 1; i <= a.length; i++) { q = [i]; for (let j = 1; j <= b.length; j++) { q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) q[j] = Math.min(q[j], pp[j - 2] + 1); } pp = p; p = q; } return p[b.length]; }
const sound = (s) => s.replace(/ph/g, "f").replace(/ck|q/g, "k").replace(/c(?=[eiy])/g, "s").replace(/c/g, "k").replace(/z/g, "s").replace(/gh/g, "").replace(/(.)\1+/g, "$1").replace(/(?<=\w)[aeiouy]+/g, "").replace(/ /g, "");
function alike(g, t) { // 0..1
  if (!g || !t) return 0; if (g === t) return 1;
  const r = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length), full = Math.max(r(g, t), r(g.replace(/ /g, ""), t.replace(/ /g, "")));
  const G = g.split(" "), T = t.split(" "), hit = T.filter((w) => G.some((x) => x === w || (w.length > 3 && lev(x, w) <= Math.floor(w.length / 4)))).length / T.length;
  const words = T.length > 2 && G.length <= T.length + 4 ? (hit >= .99 ? .95 : hit * .98) : hit >= .99 && G.length <= T.length + 2 ? .86 : 0;
  const a = sound(g), b = sound(t), snd = b.length >= 5 ? r(a, b) * .93 : 0;
  return Math.max(full, words, snd);
}
const songScore = (g, s) => Math.max(...[s.title, s.title.replace(/\(.*?\)/g, ""), ...s.alt].map(norm).filter(Boolean).map((t) => alike(g, t)));
// right if it's close to this title and not closer to a different song in the list
function guessCheck(text, song, all) {
  const g = norm(text); if (g.length < 3) return { ok: false, near: false };
  const v = songScore(g, song), other = Math.max(0, ...all.filter((x) => x.id !== song.id && norm(x.title) !== norm(song.title)).map((x) => songScore(g, x)));
  return { ok: v >= .8 && (v >= other || v === 1), near: v >= .55 && v >= other - .1 };
}
if (typeof module !== "undefined") module.exports = { WORDS, SONGS, PARTNER, guessCheck, norm, songScore };
