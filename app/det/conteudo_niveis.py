"""Níveis das pontas (2026-11-20) para a prova adaptativa: A2 (mais fácil) e C2
(mais difícil). Mesmas regras: tudo original, imita só o formato do DET.
FIB: o trecho entre {{ }} é o que o aluno digita (o começo da palavra aparece)."""

RS = {
    "A2": [
        ("house", "hause"), ("water", "wather"), ("happy", "hapy"), ("school", "scool"), ("money", "mony"),
        ("chair", "chiar"), ("window", "windo"), ("people", "peeple"), ("morning", "mornin"), ("yellow", "yelow"),
        ("sister", "sistter"), ("orange", "orenge"), ("street", "streat"), ("teacher", "teatcher"), ("animal", "animel"),
        ("sleep", "sleap"), ("bread", "bred"), ("green", "grean"), ("work", "wurk"), ("table", "tabel"),
        ("doctor", "docter"), ("summer", "sumer"), ("night", "nite"), ("cheap", "cheep"),
    ],
    "C2": [
        ("obfuscate", "obfusticate"), ("recalcitrant", "recalcitive"), ("sycophant", "sycophrant"), ("lugubrious", "lugubrant"),
        ("perspicacious", "perspicatory"), ("obsequious", "obsequent"), ("insouciant", "insoucious"), ("pernicious", "pernicient"),
        ("equanimity", "equanimance"), ("quixotic", "quixotive"), ("ineffable", "ineffative"), ("vicissitude", "vicissitance"),
        ("propitious", "propitive"), ("intransigent", "intransient"), ("loquacious", "loquative"), ("munificent", "munificious"),
        ("pusillanimous", "pusillanive"), ("sanguine", "sanguinous"), ("truculent", "truculous"), ("verisimilitude", "verisimilance"),
        ("abstruse", "abstrusive"), ("inveigle", "invengle"), ("desultory", "desultive"), ("fastidious", "fastidient"),
    ],
}

FIB = {
    "A2": [
        "I usually drink a glass of mi{{lk}} before I go to bed.",
        "My sister has two cats and one do{{g}}.",
        "We go to the bea{{ch}} every summer with our family.",
        "Can you open the win{{dow}}, please? It's very hot in here.",
        "He works in a hosp{{ital}} as a nurse.",
        "I'm hun{{gry}}. Let's have lunch now.",
        "The shop is clo{{sed}} on Sundays.",
        "She wears gla{{sses}} because she can't see very well.",
        "It's cold outside, so take your jac{{ket}}.",
        "My birth{{day}} is in March.",
        "Our teacher gave us a lot of home{{work}} today.",
        "I take the b{{us}} to school every morning.",
        "They live in a small apar{{tment}} near the park.",
        "Please wash your ha{{nds}} before dinner.",
        "We need to buy some vege{{tables}} for the soup.",
        "The train lea{{ves}} at half past eight.",
        "My grandmother tells us long sto{{ries}}.",
        "I can't find my ph{{one}}. Have you seen it?",
        "It was rai{{ning}}, so we stayed at home.",
        "Do you want su{{gar}} in your coffee?",
    ],
    "C2": [
        "The minister's speech was deliberately ambi{{guous}}, leaving journalists unsure of her real position.",
        "Critics praised the novel for its meti{{culous}} attention to historical detail.",
        "The negotiations reached an imp{{asse}} when neither side was willing to compromise.",
        "His explanation was so convo{{luted}} that nobody in the room could follow it.",
        "The committee voted to resc{{ind}} the decision after new evidence emerged.",
        "Her remarks were seen as a tacit endor{{sement}} of the controversial policy.",
        "The company's profits have been dwin{{dling}} for several consecutive quarters.",
        "Despite the setbacks, the team remained remar{{kably}} optimistic about the outcome.",
        "The documentary offers a scat{{hing}} critique of the fashion industry.",
        "Scientists remain scep{{tical}} about the long-term benefits of the treatment.",
        "The author's prose is dense but reward{{ing}} for patient readers.",
        "The decision was met with wide{{spread}} condemnation from human rights groups.",
        "His apology seemed perfu{{nctory}} rather than sincere.",
        "The museum houses an unpar{{alleled}} collection of medieval manuscripts.",
        "Rising sea levels pose an exis{{tential}} threat to several island nations.",
        "The plot is full of unexpected twists that keep the reader engr{{ossed}}.",
        "Her research challenges the preva{{iling}} view of how children acquire language.",
        "The two theories are not mutually exclu{{sive}}.",
        "The report was criticised for glos{{sing}} over the most serious problems.",
        "Any attempt to circum{{vent}} the rules will be severely punished.",
    ],
}

# Read and Complete (cortados automaticamente como no caderno)
RC = [
    ("A2", "My weekend", "On Saturday I got up late. After breakfast I went to the park with my friends and we played football for two hours. In the afternoon it started to rain, so we went to my house and watched a film. My mother made pizza for everybody. It was a very good day."),
    ("A2", "The new café", "There is a new café near my school. It is small but very nice, and the food is not expensive. They have sandwiches, cakes and fresh fruit juice. Many students go there after class to talk and do their homework. I usually have a chocolate cake and a glass of orange juice."),
    ("A2", "Pets", "A lot of families in Brazil have a pet. Dogs are the most popular animals, but cats are popular too. Pets need food, water and a lot of attention every day. Some people also have fish or birds because they are easier to look after. Children often learn to be responsible when they have a pet."),
    ("A2", "Going to work", "My father works in the city centre. Every day he takes the train at seven o'clock and arrives at his office at eight. He likes the train because he can read the newspaper or listen to music. In the evening he comes home at about six and we have dinner together. He says the journey is long but relaxing."),
    ("C2", "The paradox of choice", "It is widely assumed that more choice inevitably leads to greater satisfaction. Psychologists, however, have repeatedly found that an abundance of options can be paralysing rather than liberating. When confronted with dozens of nearly identical products, consumers often postpone their decision altogether or later regret the option they eventually selected. The phenomenon has prompted some retailers to deliberately reduce the range of goods they offer."),
    ("C2", "Urban heat islands", "Cities are frequently several degrees warmer than the surrounding countryside. This disparity arises largely because asphalt and concrete absorb solar radiation during the day and release it slowly after dark. The consequences extend well beyond discomfort, as prolonged heat waves are associated with elevated mortality among elderly residents. Planners increasingly advocate green roofs and reflective surfaces as relatively inexpensive countermeasures."),
    ("C2", "Translation", "Translation is often portrayed as a purely mechanical substitution of one word for another. Experienced translators know that the reality is considerably more nuanced, since meaning depends heavily on context, tone and cultural assumptions. A joke that delights readers in one language may fall entirely flat in another, while an apparently neutral phrase can carry unexpected connotations. Machines have improved remarkably, yet they still struggle with irony and ambiguity."),
    ("C2", "Memory and reconstruction", "We tend to imagine memory as a faithful recording of past events. Decades of research suggest instead that every act of remembering involves a degree of reconstruction, in which details are unconsciously altered to fit our current beliefs. Eyewitnesses who are entirely convinced of their accounts have nonetheless been shown to be mistaken. Such findings carry profound implications for legal systems that rely heavily on testimony."),
]

LT = [
    ("A2", "I have two brothers and one sister."),
    ("A2", "What time do you usually get up?"),
    ("A2", "The library opens at nine in the morning."),
    ("A2", "She doesn't like coffee very much."),
    ("A2", "We went to the beach last weekend."),
    ("A2", "Can I have a glass of water, please?"),
    ("A2", "My father is a taxi driver."),
    ("A2", "It's very cold today, so wear a coat."),
    ("A2", "There are thirty students in my class."),
    ("A2", "I'm going to visit my grandmother tomorrow."),
    ("C2", "Had I known about the delay, I would have taken an earlier flight."),
    ("C2", "The proposal was rejected on the grounds that it was prohibitively expensive."),
    ("C2", "Not until the results were published did anyone realise the scale of the problem."),
    ("C2", "She has an uncanny ability to anticipate what her opponents are going to do."),
    ("C2", "Whatever the outcome of the inquiry, the damage to his reputation is irreversible."),
    ("C2", "The museum's acquisition of the painting sparked a heated debate among art historians."),
    ("C2", "It remains to be seen whether the new legislation will have any meaningful impact."),
    ("C2", "Little did they suspect that the quiet neighbour was a renowned novelist."),
    ("C2", "The government has come under mounting pressure to address the housing shortage."),
    ("C2", "Were it not for her timely intervention, the negotiations would have collapsed."),
]
