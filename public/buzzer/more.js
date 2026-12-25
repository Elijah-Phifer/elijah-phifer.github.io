// More of everything, plus the tags that the song and movie filters use.
// Tags are  era who kinds level : era 1-4, who b (kids can get it too) or a (mostly adults will), kinds are letters, level 1-3.
"use strict";
const FLT = { // "pick" chips are groups of favorites; a song can be in several
  songs: { pick: [["bk", "Black favorites"], ["mv", "Songs from Black movies"], ["kem", "KEM"]], sea: [["x", "Christmas songs"], ["n", "Not Christmas"]], era: [[1, "Before 1960"], [2, "60s and 70s"], [3, "80s and 90s"], [4, "2000 and newer"]], kind: [["p", "Pop and rock"], ["s", "Soul, R&B and rap"], ["c", "Old-school classics"], ["h", "Carols and instrumentals"], ["f", "Funny and kid songs"], ["y", "Country"], ["j", "Jazz singers"]] },
  movies: { pick: [["bk", "Black Christmas favorites"]], era: [[1, "Before 1980"], [2, "80s and 90s"], [3, "2000s"], [4, "2010 and newer"]], kind: [["f", "Family"], ["c", "Comedy"], ["r", "Romance and drama"], ["m", "Musical"], ["a", "Action"], ["t", "Cartoon"]] }
};
const FWHO = [["", "Everyone"], ["k", "Mostly kids"], ["a", "Mostly adults"]], FLV = [[1, "Easy"], [2, "Medium"], [3, "Hard"]];
const setTag = (x, t) => { const [e, w, k, l] = t.split(" "); Object.assign(x, { era: +e, who: w, kind: k, lv: +l }); return x; };
const fits = (x, f) => !x.era || !f || ((!f.pick?.length || f.pick.some((k) => k === "kem" ? /^KEM/.test(x.by || "") : x[k])) && (!f.sea?.length || f.sea.includes(x.nx ? "n" : "x")) && (!f.who || x.who === (f.who === "k" ? "b" : "a")) && (!f.era.length || f.era.includes(x.era)) && (!f.kind.length || f.kind.some((k) => x.kind.includes(k))) && (!f.lv.length || f.lv.includes(x.lv)));
const noFlt = () => ({ who: "", pick: [], sea: [], era: [], kind: [], lv: [] });

// ---- songs already in packs.js, in the same order
`3 b p 1|3 b p 1|1 b p 1|1 b c 1|1 a c 2|2 b s 1|1 b c 2|3 a h 3|1 a c 3|2 b f 1|2 a s 2|2 b p 1|1 b f 1|2 a s 2|2 b s 2|2 b c 1|2 b c 1|1 a c 1|2 a c 1|2 b f 1|2 b h 2|2 b sf 1|2 b fy 1|1 a c 1|1 b p 1|1 b f 2|2 a s 2|1 a c 2|4 b h 1|1 a c 2|4 a c 2|4 b c 1|1 a c 2|2 b c 1|1 a c 1|1 b h 2|2 a h 2|1 b h 2|3 b h 2|4 a h 2|2 b h 1|2 b hf 1|4 b p 2|4 b p 2|4 b p 2|2 a p 2|3 a p 2|3 a h 3|3 a s 3|3 a p 3`.split("|").forEach((t, i) => setTag(SONGS[i], t));
SONGS.push(...`a-XUHL6yKTM|Merry Christmas Baby|Otis Redding||2 a s 1
tT7y9xySAU0|White Christmas|Otis Redding|im dreaming of a white christmas|2 b s 1
7oYq_J3w1Ac|Give Love on Christmas Day|The Temptations||3 a s 2
nI9Bg38BKCk|Santa Claus Is Coming to Town|The Jackson 5|santas coming to town|2 b s 1
BijKMQGUNiw|Someday at Christmas|The Jackson 5||2 b s 2
sYv7SxfTE7w|Rudolph the Red-Nosed Reindeer|The Jackson 5|rudolph|2 b s 1
itdNoGtPQ3I|Please Come Home for Christmas|Charles Brown|bells will be ringing|2 a s 2
78_oef_rs2g|Rudolph the Red-Nosed Reindeer|The Temptations|rudolph|2 b s 1
Mv-N8Kwdr7Y|Silent Night|The Temptations||3 b s 1
vFTDG5Kt3_U|Let It Snow|Boyz II Men||3 a s 2
-OBKkmXgXJU|What Do the Lonely Do at Christmas?|The Emotions|what do the lonely do|2 a s 3
S65k5xdB1ew|The Christmas Song|Luther Vandross|chestnuts roasting on an open fire;merry christmas to you;chestnuts|3 a s 1
9licLoRO7NI|All I Want for Christmas Is My Two Front Teeth|Nat King Cole|my two front teeth;two front teeth|1 b cf 2
9xUFnGWWtoQ|Christmas Rappin'|Kurtis Blow|christmas rapping;christmas rap|2 a s 3
EaAdg_l38Cc|The Spirit of Christmas|Ray Charles|spirit of christmas|3 a s 3
usgpJ29Uwwc|Have Yourself a Merry Little Christmas|Whitney Houston|merry little christmas|4 b s 1
t-7ZM9lYyao|What Christmas Means to Me|CeeLo Green||4 a s 2
WKkaOaoSUyU|What Christmas Means to Me|Fantasia||4 a s 2
Jn2Lpmo3vq8|What Are You Doing New Year's Eve?|Nancy Wilson|new years eve|2 a sc 3
Z1VJ0RXc4xo|If Every Day Could Be Like Christmas|Patti LaBelle|if everyday could be like christmas|3 a s 3
gset79KMmt0|Snowman|Sia||4 b p 2
PPcpd-YBlGw|Santa, Can't You Hear Me|Kelly Clarkson & Ariana Grande||4 b p 3
z1rYmzQ8C9Q|Christmas Lights|Coldplay||4 a p 3
PhKVSZsRxQM|This Christmas|Donny Hathaway|hang all the mistletoe|2 b s 1
Q_yuO8UNGmY|Merry Christmas|Ed Sheeran & Elton John||4 b p 3
uSjq7x67kzM|Driving Home for Christmas|Chris Rea||3 a p 3
7Rv3wfwIVBc|Please Come Home for Christmas|Eagles|bells will be ringing|2 a p 2
-Z6AnCRjWX0|DJ Play a Christmas Song|Cher||4 a p 3
IJPc7esgvsA|I Wish It Could Be Christmas Everyday|Wizzard||2 a p 3
tY3MAguzzKA|Wonderful Christmastime|Straight No Chaser with Paul McCartney|simply having a wonderful christmastime|4 b p 1
PTslBTBl1X8|Merry Xmas Everybody|Slade|merry christmas everybody|2 a p 3
FDeOmxccsD0|The First Noel|Josh Groban & Faith Hill|noel|4 b h 1
eH8fEgMF7WQ|I've Got My Love to Keep Me Warm|The Tenors||4 a c 3
AEyGZlBdkaA|2000 Miles|Pretenders|two thousand miles|3 a p 3
BxogPd1kPtA|Mistletoe and Wine|Cliff Richard||3 a p 3
ydhiAOt9364|Merry Christmas Darling|Christina Perri||4 a p 3
2xttF0lM_Wk|Believe|Josh Groban, from The Polar Express|the polar express|4 b h 2
SgxPUe4dQ74|Under the Mistletoe|Kelly Clarkson & Brett Eldredge||4 b py 3
NJ6kJ7GWtv0|Lonely This Christmas|Mud||2 a p 3
4QJKhKNWy5o|Take Me Home for Christmas|Dan + Shay||4 b y 3
GqUp5K_sHd0|Officially Christmas|Dan + Shay|its officially christmas|4 b y 3
ByK84WFMaJw|Christmas Saves the Year|Twenty One Pilots||4 b p 3
emXbfEzXn6A|Where Are You, Christmas?|Pentatonix||4 b p 2
-VxHdITRRmE|God Rest Ye Merry Gentlemen|Pentatonix|tidings of comfort and joy|4 b h 2
haFHrfmfHbc|Hallelujah|Pentatonix||4 b h 1
IN3DdE5HhKM|Silent Night|Mahalia Jackson||2 a s 1
-iZGh91-v7Y|Silent Night|Michael Bublé||4 b h 1
1Injuj9c2CY|What Child Is This?|Martina McBride||3 a h 2
cVMzxv-0wWA|Happy Holiday / The Holiday Season|Andy Williams|happy holiday;happy holidays;the holiday season;its the holiday season|2 a c 2
_df7i4XOGIE|Every Year, Every Christmas|Luther Vandross||3 a s 3
vkpuvL3LbJ0|This Is Christmas|Luther Vandross||3 a s 3
AQWOyzR7QW8|Miss You Most (At Christmas Time)|Mariah Carey|miss you most at christmas time|3 a s 3
mR3DPJ8sOk4|The Star|Mariah Carey||4 b s 3
UqItlHUSN-4|Deck the Halls|Pentatonix|deck the hall;fa la la|4 b h 1
kORRidv-p0Y|Deck the Halls|Nat King Cole|deck the hall;fa la la|2 b c 1
GjtYtBGrP6Y|Away in a Manger|Pentatonix||4 b h 1
hHz3iVmlc-4|Frosty the Snowman|Gene Autry|frosty|1 b f 1
ATZ6brQjtAc|Santa Claus Is Coming to Town|Frank Sinatra|santas coming to town|1 b c 1
yHGVECeC58U|Have Yourself a Merry Little Christmas|Luther Vandross|merry little christmas|3 a s 1
8y2SMe9hL1s|The Little Drummer Boy|Whitney Houston|drummer boy;pa rum pum pum pum|3 b s 2
Yy1aZQR1g5E|Silver Bells|Dean Martin||2 a c 2
8eTA-AF4-bw|Feliz Navidad|Boney M.|i wanna wish you a merry christmas|3 b p 1
oIKt5p3UmXg|Winter Wonderland|Michael Bublé|walking in a winter wonderland|4 b c 1
5QFKKap5V3U|A Marshmallow World|Dean Martin|marshmallow world in the winter|2 b c 2
ktAdddKQ-NY|White Christmas|The Drifters|im dreaming of a white christmas|1 b s 1
y1R4t5xfvO4|Santa Baby|Kylie Minogue||4 a p 1
6bbuBubZ1yE|Baby, It's Cold Outside|Idina Menzel & Michael Bublé|its cold outside|4 a c 1
Axar1EksmOs|Jingle Bell Rock|Glee Cast||4 b p 1
Dkq3LD-4pmM|A Holly Jolly Christmas|Michael Bublé|have a holly jolly christmas|4 b c 1
7H7utYjtHlA|O Holy Night|Martina McBride||3 a h 2`.split("\n").map((l) => { const [yt, title, by, alt, t] = l.split("|"); return setTag({ id: "s" + yt, yt, title, by, alt: alt ? alt.split(";") : [] }, t); }));

// ---- movies already in movies.js, in the same order
`2 b fc 1|4 a c 2|4 a rf 3|2 a c 1|4 a r 2|2 a rm 2|3 b fc 1|3 a r 3|2 a c 2|3 a mr 3|2 b fc 2|4 a mr 3|3 b fc 1|4 a cr 3|2 b fc 1|3 a c 2|3 b ft 1|3 a rc 2|2 a a 1|2 b tm 1|4 b fc 2|4 b fm 2|4 a cr 2|4 a rm 3|1 a r 2|3 a cr 2|1 a m 2|4 b fc 2|4 b ac 2|2 b fc 1`.split("|").forEach((t, i) => setTag(MOVIES[i], t));
MOVIES.push(...`An orphan boy gets separated from the jazz musician who wants to be his daddy, so he writes to Santa to put the family back together. Cicely Tyson and Sammy Davis Jr. are in it.|The Kid Who Loved Christmas|The Preacher's Wife;Black Nativity;Holiday Rush||2 b r 3
A writer brings his American fiancee home to London to meet his big Caribbean family, and forgets to mention that his ex is a pop star they still love.|Boxing Day|The Holiday;Love Actually;This Christmas||4 a rc 3
Ving Rhames plays a big-hearted drag performer who takes in a struggling mama and her little girl and becomes the family they need.|Holiday Heart|The Preacher's Wife;Last Holiday;Black Nativity||3 a r 3
A worried boy with a big round head directs the school play and picks the saddest little tree on the whole lot.|A Charlie Brown Christmas|Frosty the Snowman;Klaus;The Polar Express|charlie brown;peanuts|1 b ft 1
A young buck gets left out of all the games because his nose lights up, so he runs off with an elf who would rather be a dentist.|Rudolph the Red-Nosed Reindeer|Frosty the Snowman;Arthur Christmas;Elf|rudolph|1 b ftm 1
Somebody put a magician's old hat on a pile of snow, and now it's up walking, talking and wishing folks a happy birthday.|Frosty the Snowman|Rudolph the Red-Nosed Reindeer;A Charlie Brown Christmas;The Polar Express|frosty|1 b ftm 1
Michael Caine is a mean old boss and takes this role completely seriously, even though his whole staff is made of felt.|The Muppet Christmas Carol|Scrooged;A Charlie Brown Christmas;Klaus|muppets;muppet christmas carol;the muppets christmas carol|2 b fm 2
The laziest mailman in the world gets sent to a frozen island full of feuding families, and one quiet toymaker changes everything.|Klaus|Arthur Christmas;The Christmas Chronicles;The Polar Express||4 b ft 2
One little girl's present got left behind, so Santa's clumsy younger son grabs Grandpa and an old sleigh to fix it before sunrise.|Arthur Christmas|Klaus;Noelle;The Santa Clause||4 b ft 2
A brother and sister sneak into the sleigh, wreck the whole thing, and spend the night running around Chicago with Kurt Russell in a red suit.|The Christmas Chronicles|Noelle;The Santa Clause;Red One|christmas chronicles|4 b f 2
Santa's son got cold feet and ran off to teach yoga in Phoenix, so his sister has to go get him and maybe do the job herself.|Noelle|The Christmas Chronicles;Arthur Christmas;Elf||4 b fc 3
Same kid, same two burglars, but now he's alone in New York City with his daddy's credit card and a very fancy hotel room.|Home Alone 2|Elf;Jingle All the Way;Miracle on 34th Street|home alone 2 lost in new york;lost in new york|2 b fc 1
The department store Santa says he's the real one, and it takes a whole courtroom to settle it.|Miracle on 34th Street|It's a Wonderful Life;White Christmas;The Santa Clause|miracle on 34th|1 b fr 1
Two song-and-dance Army buddies follow two singing sisters to a Vermont inn with no snow and put on a show to save it.|White Christmas|Holiday Inn;It's a Wonderful Life;Miracle on 34th Street||1 a mr 2
Bing Crosby opens a hotel that only does business on holidays, and Fred Astaire keeps trying to dance off with his girl.|Holiday Inn|White Christmas;Miracle on 34th Street;Last Holiday||1 a mr 3
Bill Murray is a TV boss so mean that three ghosts show up while he's trying to put on his own live Christmas show.|Scrooged|Trading Places;The Muppet Christmas Carol;Gremlins||2 a c 2
Daddy brought home a cute furry pet with three simple rules. The family broke every one, and the whole town paid for it.|Gremlins|Scrooged;Klaus;Home Alone||2 a ca 2
Half of London falls in love at the same time, and one man says it with giant cue cards at his best friend's front door.|Love Actually|The Holiday;Four Christmases;Last Holiday||3 a rc 2
Two women fed up with men swap houses for Christmas. One gets a mansion in Los Angeles and one gets a tiny English cottage.|The Holiday|Love Actually;Four Christmases;Last Holiday|holiday|3 a rc 2
Their flight got canceled, so this couple has to visit all of their divorced parents in one day. Nobody brought enough patience.|Four Christmases|The Holiday;Almost Christmas;Christmas Vacation|4 christmases|3 a c 2
The Grinch's neighbors are at it again in this cartoon, and this time Benedict Cumberbatch is the one doing the complaining.|The Grinch (2018)|Klaus;Arthur Christmas;Frosty the Snowman|the grinch;grinch;how the grinch stole christmas|4 b ft 1`.split("\n").map((l) => { const [q, title, wrong, alt, t] = l.split("|"); return setTag({ id: "mx" + slug(title), q, title, wrong: wrong.split(";"), alt: alt ? alt.split(";") : [], yt: "", at: 0, meme: null }, t); }));

// ---- Black Christmas favorites: a filter of its own, on top of the others
// jazz singers
SONGS.push(...`DUyxx4Hsjeg|Jingle Bells|Ella Fitzgerald||2 b cj 1
xBtpDRKGpNU|Santa Claus Is Coming to Town|Ella Fitzgerald|santas coming to town|2 b cj 1
NRSvczD9840|Sleigh Ride|Ella Fitzgerald||2 b cj 2
QsMrCFeacS0|Have Yourself a Merry Little Christmas|Ella Fitzgerald|merry little christmas|2 b cj 1
eJ2OWo0wfiU|Let It Snow! Let It Snow! Let It Snow!|Ella Fitzgerald|let it snow|2 b cj 1
Pc5i3_7_u9w|Rudolph the Red-Nosed Reindeer|Ella Fitzgerald|rudolph;red nosed reindeer|2 b cj 1
cqIpxPvhb_8|'Zat You, Santa Claus?|Louis Armstrong|is that you santa claus;zat you santa|1 a cj 2
F12a21dx144|Cool Yule|Louis Armstrong||1 a cj 3
vWw9AEe0i38|Christmas in New Orleans|Louis Armstrong||1 a cj 3
RiT1lZ6pkK4|The Christmas Song|Mel Tormé|chestnuts roasting on an open fire;merry christmas to you;chestnuts|2 a cj 1
NckGJ2Nx2Rc|Silent Night|Dinah Washington||1 b hj 1
r0KWCfonbms|Jingle Bells|Diana Krall||4 b cj 2
cfzK-pXE5-A|The Man with the Bag|Kay Starr|everybodys waiting for the man with the bag;man with the bag|1 a cj 2
0zROxhiH5EE|It's Christmas Time Again|Peggy Lee|christmas time again|1 a cj 3
wYUDVjHTchs|Christmas Time Is Here|Nancy Wilson|charlie brown christmas|4 b cj 2
d2jKgrhBGJ4|Angels We Have Heard on High|Nancy Wilson|gloria;angels we have heard|4 b hj 2
yI6m2WQxxhE|The Christmas Song|Nancy Wilson|chestnuts roasting on an open fire;merry christmas to you;chestnuts|4 b cj 1
6eY7lQLLftA|Santa Baby|Laufey||4 b cj 1
LaR1u3z7wpA|The First Noel|Nat King Cole|first noel|2 b hj 1
KtZ6rmdfUv8|Away in a Manger|Nat King Cole||2 b hj 1
APaZ3lGZWbg|Frosty the Snowman|Nat King Cole|frosty|1 b cfj 1`.split("\n").map((l) => { const [yt, title, by, alt, t] = l.split("|"); return setTag({ id: "s" + yt, yt, title, by, alt: alt ? alt.split(";") : [] }, t); }));
SONGS.forEach((x) => { if (/Nat King|Nancy Wilson|Guaraldi|Eartha|Sinatra/.test(x.by) && x.kind && !x.kind.includes("j")) x.kind += "j"; });
// KEM and songs from Black movies. The last letters: x a Christmas song, n not one, m from a movie.
SONGS.push(...`JTL2QGlibo4|Sleigh Ride|TLC||3 b s 2|x
tw-zv89q0yo|Christmas Time Again|Ashanti|its christmas time again|4 a s 3|x
JgCB4pEgZYE|Soul Holidays|Sounds of Blackness|soul holiday|3 a s 3|x
pBLDd_brEjk|O Come All Ye Faithful|Kirk Franklin|come all ye faithful|3 b sh 1|x
ramC2fjf89E|8 Days of Christmas|Destiny's Child|eight days of christmas|4 b s 1|x
5xMWI3JtNdQ|Baby, It's Cold Outside|Vanessa Williams|its cold outside|3 a s 1|x
Qdgksm4wvDY|My Favorite Things|The Supremes|favorite things;these are a few of my favorite things|2 b s 1|x
GSJ_gSQJzqE|Jingle Bells|Natalie Cole||3 b sj 1|x
wHbGOkKlH8k|Someday at Christmas|Stevie Wonder|some day at christmas|2 b s 2|x
3hfqK11wLy0|The Chipmunk Song (Christmas Don't Be Late)|Bryson Tiller|chipmunk song;christmas dont be late|4 b s 2|x
PlCSu0-cRqM|Run Rudolph Run|Chuck Berry|run run rudolph|1 b sc 1|x
ixfJdZQ3EMs|Gee Whiz, It's Christmas|Carla Thomas|gee whiz|2 a s 3|x
knTwDZY7DzY|Please Come Home for Christmas|Aaron Neville|come home for christmas|3 a s 2|x
I6LTIZcfsrI|Give Love on Christmas Day|Ledisi|give love|4 a s 2|x
GRFG-sdAulk|Winter Wonderland|Bryson Tiller|walking in a winter wonderland|4 b s 1|x
-mXc0xrPt04|Do You Hear What I Hear?|Whitney Houston||3 b sh 1|x
7oTp71aY80I|Sleigh Ride|Tamar Braxton||4 b s 1|x
tcgpvqdgTGM|Christmas Time Is Here|Toni Braxton||4 a s 2|x
tAnptDNOO6U|Give Love on Christmas Day|Johnny Gill|give love|3 a s 2|x
e6AuKv20HPs|I Can Hardly Wait 'Til Christmas|The O'Jays|i can hardly wait until christmas;cant hardly wait til christmas;hardly wait til christmas|3 a s 3|x
u0iD7W1_MF4|Jesus Is the Reason for the Season|Kirk Franklin|reason for the season|3 b sh 1|x
rKEDGApO8D8|I Want to Come Home for Christmas|Marvin Gaye|come home for christmas;i wanna come home for christmas|2 a s 2|x
Ourp_aCaOCE|Litmas|DRAM||4 b s 3|x
SuxKvwm0HH0|Someday at Christmas|Mario|some day at christmas|4 b s 2|x
kZHjVORa4EM|I Got Your Christmas Right Here|Aloe Blacc|christmas right here;got your christmas right here|4 a s 3|x
uE0osjV0mOI|White Christmas|The O'Jays||3 b s 1|x
ibLZJvbW430|Winter Wonderland|Aretha Franklin|walking in a winter wonderland|2 b s 1|x
TlCgsVQ6xCE|Baby, It's Cold Outside|Fantasia|its cold outside|4 a s 1|x
lVSQnn7asKs|Frosty the Snowman|Ella Fitzgerald|frosty|2 b fj 1|x
aEUXjyL5Vys|The Christmas Song|Alex Isley|chestnuts roasting on an open fire;merry christmas to you;chestnuts|4 a s 1|x
-hNBhifR4Ig|A Merry Black Christmas|Leon Bridges|merry black christmas|4 a s 3|x
TlzqH54EWjY|Give Love on Christmas Day|PJ Morton|give love|4 a s 2|x
8aa3OCTyY68|God Rest Ye Merry Gentlemen|Kenny Lattimore|tidings of comfort and joy;god rest you merry gentlemen|3 a sh 2|x
DiV7ffrd4mo|Be Mine for Christmas|KEM and Ledisi|be mine|4 b s 1|x
dHd89cWxoNI|A Christmas Song for You|KEM|christmas song for you|4 a s 2|x
jxCNVKVF8LY|Doo Wop Christmas|KEM|thats what christmas is all about|4 a s 2|x
-4kOoUlwFFg|Merry Christmas Baby|KEM||4 a s 1|x
36AhzX0QKho|Glorify the King|KEM||4 a sh 3|x
ae4OCGoiDko|Jesus|KEM with Patti LaBelle and Ronald Isley||4 a sh 3|x
4zb6Dbp7VjU|Love Calls|KEM||4 a s 2|n
MVBmBR7kL-w|I Can't Stop Loving You|KEM|cant stop loving you|4 a s 1|n
oOfGGjr6Aq4|Share My Life|KEM||4 a s 3|n
RXlExEqPZjk|Ease on Down the Road|Diana Ross and Michael Jackson, from The Wiz|ease on down|2 b s 1|nm
sRKT_CVeWt0|Home|Diana Ross, from The Wiz|when i think of home|2 a s 1|nm
Q9RtLGrdm68|You Can't Win|Michael Jackson, from The Wiz|cant win|2 a s 2|nm
60Byn4vHcO8|Believe in Yourself|Lena Horne, from The Wiz|if you believe;believe in yourself if you believe|2 a s 2|nm
_7_k4aU6UtY|Don't Nobody Bring Me No Bad News|Mabel King, from The Wiz|no bad news;bring me no bad news|2 a s 1|nm
6GCo8FVco58|Mean Ole Lion|Ted Ross, from The Wiz|im a mean ole lion;mean old lion|2 b s 2|nm
0HDfPl2K3ws|Slide Some Oil to Me|Nipsey Russell, from The Wiz|slide some oil|2 b s 2|nm
fc7_1GAYNOw|A Brand New Day|The Wiz cast|brand new day;everybody rejoice;cant you feel a brand new day|2 b s 1|nm
FQGt6VNm_iQ|I Believe in You and Me|Whitney Houston, from The Preacher's Wife|believe in you and me|3 a s 1|nm
sWa5vE4MUpU|Step by Step|Whitney Houston, from The Preacher's Wife||3 a s 2|nm
l1zHFT4zsa8|Joy to the World|Whitney Houston and the Georgia Mass Choir, from The Preacher's Wife||3 b sh 1|xm
eump2RG4TGQ|Who Would Imagine a King|Whitney Houston, from The Preacher's Wife|imagine a king|3 a sh 3|xm
b9XNyeeJZ2k|This Christmas|Chris Brown, from This Christmas|hang all the mistletoe|4 b s 1|xm
VvUPtjz0iFk|This Day|Usher and Kiana Ledé, from Jingle Jangle||4 b s 3|xm
wrTuV4Szxzo|Exhale (Shoop Shoop)|Whitney Houston, from Waiting to Exhale|exhale;shoop shoop;shoop|3 a s 1|nm
RQIAlOAOHkk|A Song for Mama|Boyz II Men, from Soul Food|song for mama;mama|3 a s 1|nm
_ympijPVXbc|Listen|Beyoncé, from Dreamgirls||4 a s 1|nm
nFmCsrwWmLY|And I Am Telling You I'm Not Going|Jennifer Hudson, from Dreamgirls|and i am telling you;and im telling you;im not going|4 a s 1|nm
VMPuhHVIIp0|One Night Only|Beyoncé and Jennifer Hudson, from Dreamgirls||4 a s 2|nm
HPslk0aa2ZU|Joyful, Joyful|Lauryn Hill, from Sister Act 2|joyful joyful we adore thee|3 b sh 1|nm
z-4mtA6Z88k|Oh Happy Day|The choir from Sister Act 2|o happy day|3 b sh 1|nm
3JWTaaS7LdU|I Will Always Love You|Whitney Houston, from The Bodyguard|always love you|3 a s 1|nm
FxYw0XPEoKE|I Have Nothing|Whitney Houston, from The Bodyguard|have nothing|3 a s 1|nm`.split("\n").map((l) => { const [yt, title, by, alt, t, o] = l.split("|"); return setTag({ id: "s" + yt, yt, title, by, alt: alt ? alt.split(";") : [], nx: o[0] === "n", mv: o.includes("m"), bk: true }, t); }));
SONGS.forEach((x) => { x.bk = x.bk || /Mariah|Stevie|Jackson 5|Otis|Temptations|Luther|Whitney|Donny|Mahalia|Nat King|Eartha|Darlene|Ronettes|Crystals|Run-DMC|Mathis|Drifters|Charles Brown|Boyz|Emotions|Kurtis|Ray Charles|CeeLo|Fantasia|Nancy Wilson|LaBelle|Ella Fitz|Armstrong|Dinah Wash/.test(x.by); });
MOVIES.forEach((x) => { x.bk = ["A Madea Christmas", "Holiday Rush", "The Best Man Holiday", "The Preacher's Wife", "The Perfect Holiday", "Trading Places", "A Diva's Christmas Carol", "Black Nativity", "Merry Liddle Christmas", "Friday After Next", "This Christmas", "Candy Cane Lane", "Jingle Jangle", "Almost Christmas", "Meet Me Next Christmas", "Last Holiday", "The Wiz", "Dashing Through the Snow", "The Kid Who Loved Christmas", "Boxing Day", "Holiday Heart"].includes(x.title); });

// ---- song association
WORDS.push(...Object.entries({
  100: "Hello:Hello|Sing:Sing|Light:This Little Light of Mine|Joy:Joy to the World|Holy:O Holy Night|Merry:We Wish You a Merry Christmas|Jingle:Jingle Bells|Good:Good Vibrations|Day:Lovely Day|King:We Three Kings|Little:Every Little Step|One:One Love|Black:Back in Black|Everybody:Everybody (Backstreet's Back)|Mama:A Song for Mama|Papa:Papa Was a Rollin' Stone|Walk:Walk This Way|Run:Run the World (Girls)|Jump:Jump Around|Work:Work|Lady:Lady Marmalade|Woman:No Woman, No Cry|Town:Santa Claus Is Coming to Town|Wish:When You Wish Upon a Star|Believe:I Believe I Can Fly|Music:The Sound of Music|Song:Killing Me Softly with His Song|Stay:Stay|Go:Let It Go|Back:Baby Got Back|Down:Get Down on It|Hot:Hot in Herre (in the lyrics)|Cold:Baby, It's Cold Outside",
  200: "Butterfly:Butterfly|Broken:Broken Wings|Telephone:Telephone|Bad:Bad Guy|Green:Green Green Grass of Home|Purple:Purple Haze|Yellow:Yellow|Pink:Pink Pony Club|Brown:Brown Eyed Girl|Sky:Lucy in the Sky with Diamonds|Church:Take Me to Church|Bed:Bed of Roses|Door:Knockin' on Heaven's Door|House:Our House|City:We Built This City|Country:Take Me Home, Country Roads|School:School's Out|Saturday:Saturday Night's Alright for Fighting|Sunday:Sunday Morning|Morning:Angel of the Morning|September:September|Birthday:Happy Birthday|Rich:Rich Girl|Superstar:Superstar|Hero:Hero|Freedom:Freedom! '90|Respect:Respect|Lonely:Lonely|Sorry:Sorry|Tears:Tears in Heaven|Heaven:Stairway to Heaven|Ring:Single Ladies (in the lyrics)|Drive:Drive|Wall:Another Brick in the Wall|Game:Wicked Game|Jesus:Jesus Loves Me|Amazing:Amazing Grace|Hands:He's Got the Whole World in His Hands|Stand:Stand by Me|Lean:Lean on Me|Candy:Candy Rain|Honey:Honey|Wine:Red Red Wine|Hello Kitty:Hello Kitty",
  300: "Cake:Cake by the Ocean|Cherry:Cherry Pie|Strawberry:Strawberry Fields Forever|Peaches:Peaches|Tiger:Eye of the Tiger|Lion:The Lion Sleeps Tonight|Wolf:Hungry Like the Wolf|Cat:Cat's in the Cradle|Horse:A Horse with No Name|Fox:The Fox (What Does the Fox Say?)|Monkey:Brass Monkey|Airplane:Airplanes|Boat:Row, Row, Row Your Boat|Bus:The Wheels on the Bus|Highway:Life Is a Highway|Georgia:Georgia on My Mind|California:California Love|Memphis:Walking in Memphis|New York:Empire State of Mind (in the lyrics)|New Orleans:Walking to New Orleans|Baton Rouge:Callin' Baton Rouge|Africa:Africa|Maria:Maria Maria|Halo:Halo|Dress:Devil with a Blue Dress On|Hat:You Can Leave Your Hat On|Boots:These Boots Are Made for Walkin'|Hammer:If I Had a Hammer|Cupid:Cupid Shuffle|Slide:Cha Cha Slide|Wobble:Wobble|Twist:The Twist|Thousand:A Thousand Miles|Seven:Seven Nation Army|Nine:9 to 5|Piano:Piano Man|Guitar:While My Guitar Gently Weeps|Wannabe:Wannabe|Waterfalls:Waterfalls|Sleigh:Sleigh Ride|Mistletoe:Mistletoe|Angels:Angels We Have Heard on High",
  500: "Volcano:Volcano|Dinosaur:Walk the Dinosaur|Toothbrush:Toothbrush|Satellite:Satellite|Jupiter:Drops of Jupiter|Mars:Life on Mars?|Gravity:Gravity|Tornado:Tornado|Crocodile:Crocodile Rock|Buffalo:Buffalo Soldier|Unicorn:The Unicorn|Dragon:Puff, the Magic Dragon|Popcorn:Popcorn Love|Spaghetti:On Top of Spaghetti|Vegas:Viva Las Vegas|Myrrh:We Three Kings (in the lyrics)|Figgy:We Wish You a Merry Christmas (in the lyrics)|Manger:Away in a Manger|Supermodel:Supermodel|Escapade:Escapade|Karma:Karma|Gasoline:Gasoline|Cinnamon:Cinnamon Girl|Tangerine:Tangerine|Boogie:Boogie Wonderland|Butter:Butter|Titanium:Titanium|Poker:Poker Face|Lullaby:Lullaby of Birdland|Rudolph:Rudolph the Red-Nosed Reindeer|Bethlehem:O Little Town of Bethlehem|Caribbean:Caribbean Queen"
}).flatMap(([pts, l]) => l.split("|").map((x) => { const i = x.indexOf(":"); return { id: "w" + slug(x.slice(0, i)), w: x.slice(0, i), eg: x.slice(i + 1), pts: +pts }; })).filter((x) => x.w !== "Hello Kitty" && !WORDS.some((y) => y.id === x.id)));

// ---- do you know your partner
PARTNER.push(...`What's your partner's favorite Christmas cookie?|What's your favorite Christmas cookie?
What does your partner always ask for but never get?|What do you always ask for but never get?
What was your partner's favorite toy as a kid?|What was your favorite toy as a kid?
Which Christmas song would your partner be happy to never hear again?|Which Christmas song would you be happy to never hear again?
What does your partner put on their plate first at Christmas dinner?|What do you put on your plate first at Christmas dinner?
Is your partner on the naughty list or the nice list this year?|Are you on the naughty list or the nice list this year?
Does your partner wrap gifts early or at the last minute?|Do you wrap gifts early or at the last minute?
How would your partner rate their own gift wrapping from 1 to 10?|How would you rate your own gift wrapping from 1 to 10?
What's your partner's favorite kind of cereal?|What's your favorite kind of cereal?
What's your partner's favorite fast food place?|What's your favorite fast food place?
What does your partner order there?|What do you order at your favorite fast food place?
What's your partner's shoe size?|What's your shoe size?
What's your partner's middle name?|What's your middle name?
What's your partner's favorite animal?|What's your favorite animal?
What's your partner's favorite number?|What's your favorite number?
What's your partner's favorite movie of all time?|What's your favorite movie of all time?
Who is your partner's favorite singer or band?|Who is your favorite singer or band?
What's your partner's favorite ice cream flavor?|What's your favorite ice cream flavor?
What food will your partner never eat?|What food will you never eat?
What's your partner's least favorite chore?|What's your least favorite chore?
What app does your partner spend the most time on?|What app do you spend the most time on?
What would your partner say is their best feature?|What would you say is your best feature?
What's the first thing your partner does in the morning?|What's the first thing you do in the morning?
Is your partner a morning person or a night owl?|Are you a morning person or a night owl?
Would your partner pick the beach or the mountains?|Would you pick the beach or the mountains?
Would your partner rather be too hot or too cold?|Would you rather be too hot or too cold?
What would your partner's dream car be?|What would your dream car be?
What's your partner's favorite sport to watch?|What's your favorite sport to watch?
Who would play your partner in a movie?|Who would play you in a movie?
What's your partner's favorite thing to drink in the morning?|What's your favorite thing to drink in the morning?
How many pillows does your partner sleep with?|How many pillows do you sleep with?
What does your partner spend too much money on?|What do you spend too much money on?
What's your partner's favorite candy?|What's your favorite candy?
What TV show could your partner watch over and over?|What TV show could you watch over and over?
What was your partner's nickname as a kid?|What was your nickname as a kid?
Which family member does your partner act the most like?|Which family member do you act the most like?
What would your partner do with a surprise day off?|What would you do with a surprise day off?
What's your partner's biggest fashion mistake?|What's your biggest fashion mistake?
What's your partner's favorite smell?|What's your favorite smell?
What would your partner grab first if the house were on fire?|What would you grab first if the house were on fire?
What's the best meal your partner ever cooked?|What's the best meal you ever cooked?
What's your partner's favorite month?|What's your favorite month?
What does your partner say too much?|What word or phrase do you say too much?
What's your partner's New Year's resolution?|What's your New Year's resolution?
How long does it take your partner to get ready?|How long does it take you to get ready?`.split("\n").map((l) => { const [q, s] = l.split("|"); return { id: "pp" + slug(q.replace(/your partner('s)?/g, "")), q, s }; }));

// ---- Family Face-Off (points are made up and add to 100)
FEUD.push(...`Name something that makes you say "it's officially Christmas"|Putting up the tree 30,Christmas music 24,First snow or cold day 14,Hot chocolate 12,Christmas movies 10,Mariah Carey 7,The mall 3
Name something kids shake to guess what's inside|A present 52,A stocking 16,A box of candy 12,A snow globe 10,A piggy bank 7,Santa's bag 3
Name something people burn in the kitchen on Christmas|Rolls or bread 34,Cookies 24,The ham or turkey 16,Mac and cheese 12,Sweet potatoes 8,Their hand 6
Name something you'd find in Santa's sleigh|Toys or presents 46,Santa 18,The list 14,Coal 10,Snacks 8,A map 4
Name something people do while waiting for dinner to be ready|Watch TV 26,Snack 24,Play games 18,Sneak a taste 14,Talk 10,Nap 8
Name something people take pictures of at Christmas|The tree 32,Family 28,The food 16,Kids opening gifts 14,Lights 7,Pets 3
Name something you'd hate to see on your plate at dinner|Raisins in anything 26,Hair 22,A bug 18,Dry turkey 14,Fruitcake 11,Cranberry sauce 9
Name something a snowman needs|Carrot nose 32,Hat 24,Scarf 18,Coal or button eyes 14,Stick arms 9,Snow 3
Name something people hang up at Christmas|Lights 28,Stockings 26,Ornaments 20,Wreath 14,Mistletoe 9,Cards 3
Name a reason to be on the naughty list|Lying 26,Fighting 22,Talking back 20,Bad grades 14,Stealing cookies 11,Not cleaning up 7
Name something that would ruin Christmas morning|No presents 30,Being sick 20,The power going out 18,A family fight 14,The dog eating the food 10,Having to work 8
Name something people do on New Year's Eve|Watch the countdown 28,Pop fireworks 24,Party 20,Go to church 12,Kiss somebody 10,Fall asleep early 6
Name something your cousin always does at the family party|Shows up late 24,Eats too much 22,Plays on their phone 18,Asks for money 14,Dances 12,Leaves without cleaning 10
Name a food that tastes better as leftovers|Turkey or ham sandwich 26,Gumbo 22,Pizza 18,Chili 14,Dressing 12,Spaghetti 8
Name something you'd pack for a trip to the North Pole|Coat 34,Gloves 20,Boots 16,Hot chocolate 12,Hat 10,My wish list 8
Name something people argue about while decorating the tree|Which lights to use 26,Where it goes 22,If it's straight 20,Who puts up the star 16,Too many ornaments 9,Real or fake 7
Name something grandma always has in her purse|Peppermints 38,Tissue 22,Money 14,Lotion 10,Pictures 9,A Bible 7
Name something people pretend to know how to do|Cook 28,Dance 22,Sing 18,Fix things 16,Play spades 10,Speak another language 6
Name something you need two people to carry|Couch 40,Mattress 20,The Christmas tree 16,Refrigerator 12,A big TV 8,A sleeping uncle 4
Name a game families play at Christmas|Uno 26,Spades or cards 24,Charades 16,Monopoly 14,Dominoes 12,Bingo 8
Name something you hear when you call your mama|Where are you? 26,Did you eat? 24,You never call me 20,Guess who died 14,When are you coming home? 10,Hold on 6
Name something people do in the car on a long trip|Sleep 28,Sing 24,Ask "are we there yet?" 18,Eat 14,Play on their phone 10,Fight over the radio 6
Name something that's always in the junk drawer|Batteries 28,Tape 18,Old keys 16,Pens 14,Sauce packets 12,Scissors 7,Rubber bands 5
Name something you'd do if you met Santa|Take a picture 32,Ask for a gift 24,Give him cookies 16,Hug him 12,Pull his beard 10,Scream 6
Name something kids ask for that parents say no to|A puppy 34,A phone 26,Candy 14,A video game 12,To stay up late 9,A pony 5
Name something people wear to look fancy|Dress 26,Suit 24,Heels 18,Jewelry 16,Tie 10,Perfume 6
Name something that's red and green|Christmas lights 28,Watermelon 20,Wrapping paper 18,A traffic light 14,A wreath with a bow 11,Apples 9
Name an animal you might see in a nativity scene|Sheep 30,Donkey 26,Camel 22,Cow 14,Dove 5,The family dog 3
Name something people forget to buy at the store|Milk 24,Eggs 20,Butter 18,Foil 14,Tape or batteries 12,What they went for 12
Name something people do to a gift card before giving it|Put it in a card 38,Forget to load it 20,Write the amount on it 16,Hide it in a big box 14,Use it themselves 12
Name something you'd find at a Christmas parade|Santa 30,Floats 24,Marching band 20,Candy 14,Horses 7,Lights 5
Name a reason someone goes to bed early on Christmas Eve|So Santa will come 48,Parents made them 18,Tired from cooking 14,Early flight or drive 10,Bored 6,Sick 4`.split("\n").map((l, i) => mkFeud("ff" + i, ...l.split("|"))));

// ---- the Christmas Wheel
PUZZLES.push(...`Song title|Wonderful Christmastime;Please Come Home for Christmas;Deck the Halls;Away in a Manger;Silent Night;Hark the Herald Angels Sing;Santa Tell Me;This Christmas;O Come All Ye Faithful;Christmas in Hollis;Go Tell It on the Mountain;Jingle Bell Rock
Movie title|A Charlie Brown Christmas;The Muppet Christmas Carol;Jingle All the Way;Home Alone;Candy Cane Lane;Last Holiday;Friday After Next;Arthur Christmas;The Christmas Chronicles;Jingle Jangle
Phrase|Ho Ho Ho;Merry Christmas to All;And to All a Good Night;Bah Humbug;Naughty or Nice;Tis the Season;Let It Snow;Eat Drink and Be Merry;It's the Thought That Counts;Are We There Yet?;Don't Touch That Plate;Everybody Smile for the Picture;Up on the Housetop;Joy to the World;Good Tidings We Bring;Who Ate the Last Roll?
Food and drink|Candied Yams;Red Velvet Cake;Pecan Pie;Seafood Gumbo;Collard Greens;Deviled Eggs;Smoked Turkey;Banana Pudding;Caramel Popcorn;Chocolate Covered Pretzels;Christmas Cookies and Milk;Peach Cobbler;Cranberry Sauce
Around the house|Star on Top of the Tree;Wreath on the Front Door;Wrapping Paper Everywhere;Empty Cookie Plate;Toys All Over the Floor;Blow-Up Santa in the Yard;Sleeping Uncle on the Couch;Foil Plates to Go;Candles in the Window;The Good China
Who is it?|Rudolph the Red-Nosed Reindeer;The Little Drummer Boy;Ebenezer Scrooge;Jack Frost;The Nutcracker Prince;The Sugar Plum Fairy;Tiny Tim;The Elf on the Shelf;Favorite Auntie;The Cousin Who Always Comes Late
Things you do|Baking Gingerbread Cookies;Hanging the Stockings;Making a Wish List;Wearing Matching Pajamas;Driving Around to See the Lights;Drinking Hot Chocolate;Shaking the Presents;Sneaking a Taste;Having a Snowball Fight;Taking a Family Photo;Watching the Same Movie Again;Untangling the Lights
Place|The North Pole;Santa's Workshop;Winter Wonderland;Grandma's House;The Gingerbread House;Under the Mistletoe;The Candy Cane Forest;The Kids' Table;A Christmas Tree Farm
Thing|A Partridge in a Pear Tree;Twelve Drummers Drumming;Five Golden Rings;Eight Tiny Reindeer;A Lump of Coal;A Sleigh Full of Toys;Snow Globe;Jingle Bells;Christmas Card;A Brand New Bicycle`.split("\n").flatMap((l) => { const [cat, list] = l.split("|"); return list.split(";").map((t) => ({ id: "z" + slug(cat).slice(0, 3) + t.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 24), cat, t })); }).filter((x) => !PUZZLES.some((y) => y.t === x.t)));

// ---- trivia
const MOREQ = `Which reindeer shares a name with an icy space rock that grows a tail?|Comet
How many reindeer pull Santa's sleigh, counting Rudolph?|Nine
What do you traditionally do under the mistletoe?|Kiss
Which country gave us the tradition of the Christmas tree?|Germany
In "The Twelve Days of Christmas", what comes on day five?|Five golden rings
What's the name of the Grinch's dog?|Max
What color are mistletoe berries?|White
In "Frosty the Snowman", what are Frosty's eyes made of?|Coal
What does Frosty have for a nose?|A button
Which ocean is Christmas Island in?|The Indian Ocean
Who wrote "A Christmas Carol"?|Charles Dickens
What's the name of Scrooge's old business partner who comes back as a ghost?|Jacob Marley
In "Home Alone", where is the family flying to?|Paris
What are the three gifts the wise men bring?|Gold, frankincense and myrrh
What's the day after Christmas called in England?|Boxing Day
What does "Feliz Navidad" mean?|Merry Christmas
Which plant has red leaves and is given as a Christmas gift?|Poinsettia
What spicy cookie is shaped like a little man?|Gingerbread
What did Rudolph's nose help Santa see through?|Fog
In "Jingle Bells", what kind of sleigh is it?|A one-horse open sleigh
What does Santa say when he laughs?|Ho ho ho
Which song says "all is calm, all is bright"?|Silent Night
What day does Kwanzaa start?|December 26
How many candles are on a Kwanzaa kinara?|Seven
What are the small helpers in Santa's workshop called?|Elves
In "Elf", what does Buddy put on his spaghetti?|Maple syrup
What gets left in your stocking if you've been bad?|Coal
Who played six roles on the train in "The Polar Express"?|Tom Hanks
Which city drops a big ball on New Year's Eve?|New York City`.split("\n").map((l, i) => { const [prompt, answer] = l.split("|"); return { id: "mq" + i, type: "trivia", prompt, answer, pts: 100, secs: 10 }; });
if (typeof STARTER !== "undefined") STARTER.push(...MOREQ);
