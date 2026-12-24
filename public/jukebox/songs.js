// The party playlist: [YouTube video id, title, artist]. Plays whenever nobody has a song in line.
"use strict";
const SONGS = [
  // Classic crooners and oldies
  ["wKhRnZZ0cJI", "The Christmas Song", "Nat King Cole"],
  ["AN_R4pR1hck", "It's the Most Wonderful Time of the Year", "Andy Williams"],
  ["v5ryZdpEHqM", "White Christmas", "Bing Crosby"],
  ["mN7LW0Y00kE", "Let It Snow!", "Dean Martin"],
  ["sE3uRRFVsmc", "Let It Snow! Let It Snow! Let It Snow!", "Frank Sinatra"],
  ["Dkq3LD-4pmM", "Holly Jolly Christmas", "Michael Bublé"],
  ["Z0ajuTaHBtM", "Jingle Bell Rock", "Bobby Helms"],
  ["1qYz7rfgLWE", "Rockin' Around the Christmas Tree", "Brenda Lee"],
  ["N8NcQzMQN_U", "Feliz Navidad", "José Feliciano"],
  // Pop hits
  ["yXQViqx6GMY", "All I Want for Christmas Is You", "Mariah Carey"],
  ["E8gmARGvPlI", "Last Christmas", "Wham!"],
  ["YfF10ow4YEo", "Underneath the Tree", "Kelly Clarkson"],
  ["nlR0MkrRklg", "Santa Tell Me", "Ariana Grande"],
  ["gset79KMmt0", "Snowman", "Sia"],
  ["76WFkKp8Tjs", "Santa Claus Is Comin' to Town", "Bruce Springsteen"],
  ["fGFNmEOntFA", "All I Want for Christmas Is You (SuperFestive!)", "Justin Bieber and Mariah Carey"],
  // R&B, soul and gospel
  ["wnJXeOnuMCE", "Silent Night", "The Temptations"],
  ["Oswkllz_Lvs", "This Christmas", "Donny Hathaway"],
  ["2RXz9v1gIns", "Give Love on Christmas Day", "The Temptations"],
  ["n2JtrQT0Cec", "Have Yourself a Merry Little Christmas", "Jackson 5"],
  ["MaA7B9cu4kU", "Someday at Christmas", "Stevie Wonder and Andra Day"],
  ["k4s1wSCvs8k", "Let It Snow", "Boyz II Men and Brian McKnight"],
  ["73oZyC6Jc30", "Every Year, Every Christmas", "Luther Vandross"],
  ["trFv63cMk4M", "This Is Christmas", "Luther Vandross"],
  ["yHGVECeC58U", "Have Yourself a Merry Little Christmas", "Luther Vandross"],
  ["-OBKkmXgXJU", "What Do the Lonely Do at Christmas?", "The Emotions"],
  ["b9XNyeeJZ2k", "This Christmas", "Chris Brown"],
  ["l1zHFT4zsa8", "Joy to the World", "Whitney Houston and the Georgia Mass Choir"],
  ["Vg8NbBD8eHo", "The First Noël", "Whitney Houston"],
  ["XXmtrpnyfQE", "It's Christmas", "CeCe Winans"],
  ["7kD2Rw04J9s", "Hark! The Herald Angels Sing", "CeCe Winans"],
  ["3tH195XLrWE", "Fall in Love at Christmas", "Mariah Carey, Khalid and Kirk Franklin"],
];
