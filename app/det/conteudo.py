"""Conteúdo do simulador DET escrito à mão (o restante vem dos cadernos
DET Ready e DET Practice, lidos pelo gerar.py).
Tudo original: imita só o FORMATO das questões do Duolingo English Test."""

# ---------------------------------------------------------------- Read and Select
# (real, falsa) — a falsa imita um erro plausível ou é inventada com "cara" de inglês
RS = {
    "B1": [
        ("journey", "jorney"), ("neighbour", "nabour"), ("weather", "wheater"), ("friend", "freind"),
        ("believe", "beleave"), ("answer", "anser"), ("receive", "recieve"), ("beautiful", "beautifull"),
        ("tomorrow", "tomorow"), ("village", "vilage"), ("guess", "gess"), ("kitchen", "kitchin"),
        ("library", "libary"), ("holiday", "holliday"), ("famous", "famoust"), ("decide", "dicide"),
        ("borrow", "borow"), ("travel", "travell"), ("thirsty", "thursty"), ("market", "marklet"),
        ("bridge", "bridj"), ("cousin", "cozin"), ("dinner", "diner"), ("ticket", "tiquet"),
    ],
    "B2": [
        ("accommodate", "accomodate"), ("although", "altough"), ("opportunity", "oportunity"),
        ("environment", "enviroment"), ("government", "goverment"), ("knowledge", "knowlege"),
        ("necessary", "neccessary"), ("thorough", "thurough"), ("foreign", "foriegn"), ("height", "heigth"),
        ("separate", "seperate"), ("schedule", "scedule"), ("challenge", "chalenge"), ("equipment", "equippment"),
        ("throughout", "throughtout"), ("pursue", "persue"), ("leisure", "liesure"), ("achieve", "acheive"),
        ("conscious", "concious"), ("advertisement", "advertisment"), ("behaviour", "behavour"),
        ("guarantee", "garantee"), ("rhythm", "rythm"), ("occasion", "ocassion"),
    ],
    "C1": [
        ("abundant", "abunctant"), ("mitigate", "mitigrate"), ("plausible", "plausent"), ("scrutiny", "scrutery"),
        ("tangible", "tangity"), ("coherent", "coherble"), ("discern", "discrent"), ("feasible", "feasitive"),
        ("inherent", "inhertive"), ("ubiquitous", "ubiquant"), ("resilient", "resiliary"), ("paradigm", "paradome"),
        ("subtle", "suttle"), ("vivid", "vidant"), ("reluctant", "relucting"), ("ambiguous", "ambigent"),
        ("flourish", "flournish"), ("meticulous", "meticulant"), ("prevalent", "prevalous"), ("scarce", "scarsive"),
        ("candid", "candative"), ("arbitrary", "arbitrous"), ("cumbersome", "cumbersive"), ("deter", "detrive"),
    ],
}
# palavras inventadas soltas (sem par real)
RS_INVENTADAS = ["blimmer", "sprant", "glorrish", "tramble", "frelk", "plonder", "quisk", "drabble", "snerve", "wenditude"]

# ---------------------------------------------------------------- Interactive Reading
# Parágrafos: [[certa|errada|errada]] = lacuna de palavra; ______ = frase que falta.
# destaque: a resposta precisa aparecer EXATAMENTE no texto.
IR_NOVOS = [
    dict(id="ir-sono", nivel="B2", paragrafos=[
        "Teenagers are often criticised for staying up late and sleeping until noon. However, scientists now believe that this pattern is not simply a sign of laziness. During adolescence, the body begins to [[release|deliver|throw]] the sleep hormone melatonin later in the evening, which makes it difficult for young people to fall asleep early.",
        "This creates a problem, because most schools start early in the morning. Many students arrive in class having slept only six or seven hours, far less than the eight to ten hours experts [[recommend|advise|suggest to]]. ______ Tired students find it harder to concentrate, and their mood and memory can suffer.",
        "Some school districts have decided to start classes later. In several of them, attendance improved and fewer students fell asleep in class. Critics point out that a later start can complicate bus schedules and after-school activities, but supporters argue that the benefits for learning are worth the effort.",
    ],
        lacuna=["The effects of this lack of sleep are easy to see at school.",
                "Most teenagers prefer to study in the library.",
                "Melatonin is also found in some kinds of food.",
                "Buses are usually painted yellow in the United States."],
        destaque=[("Why is it hard for teenagers to fall asleep early?", "the body begins to release the sleep hormone melatonin later in the evening"),
                  ("What happened in districts that started classes later?", "attendance improved and fewer students fell asleep in class")],
        ideia=["Teenagers' natural sleep patterns clash with early school schedules, and some schools are adapting.",
               "Teenagers sleep late because they are lazy.",
               "Bus schedules are the main problem in schools today.",
               "Melatonin should be given to all students before class."],
        titulo=["Wake Up Later, Learn Better? Teenagers and School Start Times",
                "How to Choose a Good Mattress",
                "The History of School Buses",
                "Why Teenagers Love Video Games"]),
    dict(id="ir-reparo", nivel="C1", paragrafos=[
        "For much of the last century, repairing broken objects was a normal part of everyday life. People resoled their shoes, mended their clothes and took radios to small repair shops. As manufactured goods became cheaper, however, replacing an item often [[became|turned|got to]] easier and less expensive than fixing it.",
        "In recent years, a growing \"right to repair\" movement has challenged this habit. Activists argue that manufacturers deliberately make products difficult to open, refuse to sell spare parts, or [[restrict|forbid|deny]] access to repair manuals. ______ Several governments have responded by passing laws that require companies to make parts and instructions available for a number of years.",
        "Manufacturers have raised concerns about safety and intellectual property, claiming that untrained repairers could damage devices or expose users to risks. Nevertheless, the movement has gained momentum, partly because repairing products reduces electronic waste, one of the fastest-growing types of rubbish in the world.",
    ],
        lacuna=["As a result, consumers are pushed to buy new products even when the old ones could easily be fixed.",
                "Radios were invented at the end of the nineteenth century.",
                "Most shoes today are made in large factories in Asia.",
                "Repair shops usually close earlier on Saturdays."],
        destaque=[("Why did people stop repairing things?", "replacing an item often became easier and less expensive than fixing it"),
                  ("What do manufacturers worry about?", "safety and intellectual property")],
        ideia=["A movement is pushing back against products that are hard to repair, despite objections from manufacturers.",
               "Repairing radios is a popular hobby among young people.",
               "Manufacturers have always encouraged consumers to fix their devices.",
               "Electronic waste is no longer a serious problem."],
        titulo=["Fix It, Don't Bin It: The Fight for the Right to Repair",
                "A Beginner's Guide to Sewing",
                "The Golden Age of Radio",
                "Why New Phones Are Always Better"]),
]

# ---------------------------------------------------------------- Listen and Type (novos)
LT_NOVOS = [
    ("B1", "I'm going to visit my grandparents this weekend."),
    ("B1", "The supermarket is next to the bank."),
    ("B1", "Did you remember to buy some milk?"),
    ("B1", "We should leave now if we want to catch the train."),
    ("B1", "My sister has lived in Canada for five years."),
    ("B1", "It was too cold to go swimming yesterday."),
    ("B2", "If I had more free time, I would learn to play the guitar."),
    ("B2", "The museum was built at the beginning of the last century."),
    ("B2", "She's been working on her thesis since last summer."),
    ("B2", "You'd better take an umbrella in case it rains."),
    ("B2", "The price of the tickets includes a guided tour."),
    ("B2", "Not many people know that the city was once a fishing village."),
    ("C1", "The findings suggest that the policy had little effect on unemployment."),
    ("C1", "Despite the heavy traffic, we managed to arrive on time."),
    ("C1", "Only after the meeting did they realise the scale of the problem."),
    ("C1", "Such a decision would have far-reaching consequences for the industry."),
    ("C1", "The volunteers, most of whom were students, worked through the night."),
    ("C1", "It remains to be seen whether the agreement will be respected."),
]

# ---------------------------------------------------------------- Interactive Listening (nova)
IL_NOVOS = [
    dict(id="il-biblioteca", nivel="B2", cenario="You are talking to a librarian at your university.",
         falante="Librarian", voz="en-GB-SoniaNeural",
         intro="Hi there. You're looking for a quiet place to study for your exams, right? Well, the study rooms on the third floor can be booked online for up to three hours at a time. They're very popular during exam season, so I'd recommend booking at least two days in advance. You'll need your student card to get in, and please remember that food isn't allowed upstairs.",
         completar="Study rooms are on the {{third}} floor and can be booked for up to {{three}} hours. Students should book at least two {{days}} in advance and need their student {{card}} to enter. {{Food}} is not allowed upstairs.",
         turnos=[
             ("Have you booked a study room before?",
              ["No, this is my first time. How do I do it online?", "Yes, I read that book last year.", "I usually eat on the third floor.", "No, I don't have any rooms at home."]),
             ("You just go to the library website and click on 'Reservations'. Do you want me to show you on this computer?",
              ["That would be really helpful, thanks.", "No, I've never been to that website's house.", "The computer is on the desk.", "Yes, I clicked on the reservation yesterday morning."]),
             ("Here you go. It looks like everything is full on Thursday. Is another day OK for you?",
              ["Friday would be fine, if there's anything free.", "Thursday is my favourite day of the week.", "No, I'm full, thank you.", "OK, I'll eat on Thursday."]),
             ("Great, you're booked for Friday from two to five. Is there anything else I can help you with?",
              ["No, that's everything. Thanks for your help.", "Yes, it's five o'clock.", "I'm booking you on Friday too.", "You're welcome, any time."]),
         ],
         modelo="I spoke to a librarian about booking a study room. The rooms are on the third floor and can be booked online for up to three hours. Because they are popular during exams, I should book two days in advance and bring my student card. Thursday was full, so she booked a room for me on Friday from two to five."),
]

# ---------------------------------------------------------------- Fotos (Write/Speak About the Photo)
FOTOS = ["mercado-rua", "banca-frutas", "escritorio", "cafe", "ciclista", "cozinha", "estudantes",
         "aeroporto", "praia", "parque", "violinista", "musicos", "garcom", "garconete"]

# ---------------------------------------------------------------- Interactive Writing
IW = [
    ("Do you think students should be allowed to use artificial intelligence to help with homework? Explain your opinion and give examples.",
     "What rules could teachers create so that students still learn?"),
    ("Should large companies be required to let employees work from home? Explain your opinion.",
     "What might be the disadvantages for young professionals?"),
    ("Is it better to live in a big city or in a small town? Give reasons for your answer.",
     "How could small towns attract more young people?"),
    ("Some people think that tourism does more harm than good to popular destinations. Do you agree?",
     "What can tourists do to reduce their negative impact?"),
    ("Should public universities be free for everyone? Explain your position.",
     "Who should pay for higher education if it is not free?"),
    ("Do social media platforms make people more or less connected? Explain with examples.",
     "What age do you think is appropriate for children to start using social media, and why?"),
    ("Is it important to learn about history at school? Why or why not?",
     "Which period of history do you think is most useful to study, and why?"),
    ("Should governments tax sugary drinks to improve public health?",
     "What other measures could encourage people to eat more healthily?"),
]

# ---------------------------------------------------------------- Read, Then Speak
RTS = [
    ("Talk about a book, film or series that taught you something.", ["what it is about", "what you learned", "who you would recommend it to"]),
    ("Talk about a difficult decision you had to make.", ["what the options were", "what you chose", "whether you would make the same decision today"]),
    ("Talk about a tradition in your family or community.", ["what happens", "when it happens", "why it matters"]),
    ("Talk about a goal you have for the next five years.", ["what it is", "why it matters", "what you need to do"]),
    ("Talk about a place you would like to visit.", ["where it is", "why you want to go", "what you would do there"]),
    ("Talk about a person you admire.", ["who the person is", "what they have done", "how they have influenced you"]),
    ("Talk about a skill you learned outside school.", ["what the skill is", "how you learned it", "how it helps you now"]),
    ("Talk about a time you helped someone.", ["who you helped", "what you did", "how you felt afterwards"]),
]

# ---------------------------------------------------------------- Interactive Speaking (blocos de 6)
IS = [
    ["Tell me about a skill you would like to learn. Why does it interest you?",
     "Who usually helps you when you have a difficult decision to make?",
     "Describe a place in your city that visitors should not miss.",
     "Do you prefer studying alone or with other people? Why?",
     "How has technology changed the way people in your family communicate?",
     "If you could change one thing about your school or workplace, what would it be?"],
    ["What helps you concentrate when you need to study?",
     "When did you last learn something new? What was it?",
     "Should young people live abroad for a while? Why or why not?",
     "What kind of music do you listen to when you want to relax?",
     "Describe a meal that is special for your family.",
     "Do you think it is important to have a hobby? Why?"],
    ["What do you usually do on a typical weekend?",
     "Tell me about a teacher who made a difference in your life.",
     "Is it better to save money or to spend it on experiences?",
     "How do you usually get to school or work? Do you like it?",
     "What would you do if you had a whole month off?",
     "Which job do you think will be most important in the future, and why?"],
]

# ---------------------------------------------------------------- Writing Sample / Speaking Sample
WS = [
    "Describe a person who has had an important influence on your life. How did this person affect you?",
    "Some people prefer to spend money on experiences, such as travel; others prefer to buy things. Which do you prefer, and why?",
    "Describe a problem in your city and suggest a practical solution.",
    "What are the advantages and disadvantages of learning online?",
    "Describe a memorable trip you have taken. What made it special?",
    "Do you think people today work too much? Explain your opinion.",
]
SS = [
    "Some people believe that success depends mostly on luck. Do you agree? Why or why not?",
    "Describe a change you would like to see in your city and explain how it would help people.",
    "What is the most useful thing you have learned outside school? Explain how you learned it.",
    "Explain why you want to take this test and how a good result could change your future.",
    "Talk about a challenge you have overcome and what it taught you.",
    "Describe your ideal job and explain why it would suit you.",
]
