#!/usr/bin/env python3
"""Gera o banco do simulador DET: src/det/banco.json + public/det/audio/*.mp3

    python3 det/gerar.py            # só o JSON
    ~/Documents/fast-fluent/london-ready/.venv/bin/python det/gerar.py --audio   # + áudios que faltam (edge-tts)

Fontes: conteudo.py e conteudo_cadernos.py (aqui) + os cadernos DET Practice
(Fill in the Blanks e Read and Complete) e DET Ready (textos já cortados).
IDs são estáveis (hash do texto) para não quebrar tentativas antigas.
"""
import asyncio, hashlib, json, os, random, re, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(AQUI)
sys.path.insert(0, AQUI)
import conteudo as C
import conteudo_cadernos as CC
import conteudo_extra as CX
import conteudo_niveis as CN

PRACTICE = os.path.expanduser("~/Documents/fast-fluent/cadernos/det-practice/parts")
AUDIO = os.path.join(APP, "public", "det", "audio")
SAIDA = os.path.join(APP, "src", "det", "banco.json")


def hid(prefixo, texto):
    return f"{prefixo}-{hashlib.sha1(texto.encode()).hexdigest()[:7]}"


def embaralha(semente, opcoes):
    """opções com a certa em [0] → (lista embaralhada, índice da certa); sempre igual para a mesma semente"""
    idx = list(range(len(opcoes)))
    random.Random(semente).shuffle(idx)
    return [opcoes[i] for i in idx], idx.index(0)


def limpa(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html)).strip()


# --------------------------------------------------------------- Fill in the Blanks
def fib_de(texto, nivel, tema):
    m = re.search(r"([A-Za-z']*)\{\{(.+?)\}\}", texto)
    antes, depois = texto[:m.start()], texto[m.end():]
    return dict(id=hid("fib", texto), nivel=nivel, tema=tema, antes=antes, prefixo=m[1], resto=m[2], depois=depois)


def ler_fib():
    out = []
    for arq in ("02-fill-in-the-blanks.html", "04-teste-final.html"):
        s = open(os.path.join(PRACTICE, arq)).read()
        # cada set: <h3>…Set N · tema <span class="setlvl">B1</span>… seguido de <ol class="ex fib">
        for bloco in re.finditer(r"<h3>((?:(?!</h3>).)*)</h3>\s*<ol class=\"ex fib\">(.*?)</ol>", s, re.S):
            cab = bloco[1]
            nivel = (re.search(r"setlvl\">(\w+)<", cab) or [None, "B2"])[1]
            tema = limpa(re.sub(r"<span class=\"(setlvl|timer|sk)\">.*?</span>", "", cab)).strip(" ·")
            tema = re.sub(r"^\d+ · ", "", tema)
            for li in re.findall(r"<li>(.*?)</li>", bloco[2], re.S):
                out.append(fib_de(limpa(li), nivel, tema))
    return out


# --------------------------------------------------------------- Read and Complete
def ctest(text):
    """Mesmo corte do caderno: 1ª e última frase inteiras; no meio, uma palavra sim,
    outra não, perde a metade final (fica a primeira metade arredondada para baixo)."""
    text = " ".join(text.split())
    sents = re.split(r"(?<=[.!?])\s+", text)
    n, out = 0, [sents[0]]
    for s in sents[1:-1]:
        toks = re.split(r"(\s+)", s)
        for i, t in enumerate(toks):
            m = re.fullmatch(r"([(“\"]?)([a-z]{2,})([.,;:!?)”\"]*)", t)
            if not m:
                continue
            n += 1
            if n % 2 == 0:
                w = m[2]
                k = len(w) // 2
                toks[i] = f"{m[1]}{w[:k]}{{{{{w[k:]}}}}}{m[3]}"
        out.append("".join(toks))
    out.append(sents[-1])
    return " ".join(out)


def rc_tokens(cortado):
    """'th{{at}} learning' → [{t:'th', r:'at'}, {t:' learning'}]"""
    partes, pos = [], 0
    for m in re.finditer(r"([A-Za-z']*)\{\{(.+?)\}\}", cortado):
        if m.start() > pos:
            partes.append({"t": cortado[pos:m.start()]})
        partes.append({"p": m[1], "r": m[2]})
        pos = m.end()
    if pos < len(cortado):
        partes.append({"t": cortado[pos:]})
    return partes


RC_PRONTOS = [  # DET Ready: já vêm cortados à mão
    ("B1", "Learning languages", "Many people believe th{{at}} learning a new lang{{uage}} is only possible wh{{en}} you are young. Howe{{ver}}, recent studies sug{{gest}} that adults can al{{so}} make excellent prog{{ress}}. What matters most i{{s}} regular practice a{{nd}} a clear reason f{{or}} studying."),
    ("B1", "Coffee", "Coffee is one of t{{he}} most popular dri{{nks}} in the world. It wa{{s}} first grown in Afr{{ica}}, but today Bra{{zil}} produces more th{{an}} any other coun{{try}}. Climate change, howe{{ver}}, may make i{{t}} harder for far{{mers}} to grow good bea{{ns}} in the fut{{ure}}."),
    ("B2", "The brain at night", "The human brain cons{{umes}} about twenty per{{cent}} of the body's ene{{rgy}}, even though i{{t}} represents only a sm{{all}} part of our wei{{ght}}. During sleep, i{{t}} does not simply re{{st}}. Instead, it org{{anizes}} memories and rem{{oves}} waste produced dur{{ing}} the day."),
    ("B2", "Volunteering", "Volunteering offers bene{{fits}} to both communities a{{nd}} the people who he{{lp}}. Those who give th{{eir}} time often develop n{{ew}} skills and me{{et}} people from diff{{erent}} backgrounds. Some emp{{loyers}} also value this expe{{rience}} when they cho{{ose}} candidates."),
]


def ler_rc():
    out = []
    for arq in ("03-read-and-complete.html", "04-teste-final.html"):
        s = open(os.path.join(PRACTICE, arq)).read()
        for m in re.finditer(r"<h3>((?:(?!</h3>).)*)</h3>\s*(?:<p[^>]*>.*?</p>\s*)?<ct>(.*?)</ct>", s, re.S):
            cab = m[1]
            nivel = (re.search(r"setlvl\">(\w+)<", cab) or [None, "B2"])[1]
            tema = limpa(re.sub(r"<span class=\"(setlvl|timer|sk)\">.*?</span>", "", cab))
            tema = re.split(r" · ", tema)[-1].strip()
            txt = limpa(m[2])
            out.append(dict(id=hid("rc", txt), nivel=nivel, tema=tema, partes=rc_tokens(ctest(txt))))
    for nivel, tema, txt in RC_PRONTOS:
        out.append(dict(id=hid("rc", txt), nivel=nivel, tema=tema, partes=rc_tokens(txt)))
    return out


# --------------------------------------------------------------- Interactive Reading
def ir_de(d):
    pars = []
    for i, p in enumerate(d["paragrafos"]):
        partes, pos = [], 0
        for m in re.finditer(r"\[\[(.+?)\]\]|______", p):
            if m.start() > pos:
                partes.append({"t": p[pos:m.start()]})
            if m[0] == "______":
                partes.append({"lacuna": True})
            else:
                ops, certa = embaralha(f"{d['id']}-{i}-{m.start()}", m[1].split("|"))
                partes.append({"opcoes": ops, "certa": certa})
            pos = m.end()
        if pos < len(p):
            partes.append({"t": p[pos:]})
        pars.append(partes)
    texto_puro = " ".join(re.sub(r"\[\[(.+?)\|.*?\]\]", r"\1", p) for p in d["paragrafos"])
    for _, resp in d["destaque"]:
        assert resp in texto_puro, f"{d['id']}: destaque não está no texto: {resp}"
    q = lambda k: dict(zip(("opcoes", "certa"), embaralha(d["id"] + k, d[k])))
    return dict(id=d["id"], nivel=d["nivel"], paragrafos=pars, lacuna=q("lacuna"),
                destaque=[{"pergunta": p, "resposta": r} for p, r in d["destaque"]],
                ideia=q("ideia"), titulo=q("titulo"))


# --------------------------------------------------------------- Áudios
VOZES_LT = ["en-US-AndrewMultilingualNeural", "en-GB-SoniaNeural", "en-US-AvaMultilingualNeural", "en-GB-RyanNeural"]
AUDIOS = {}  # nome → (texto, voz)


def audio(nome, texto, voz):
    AUDIOS[nome] = (texto, voz)
    return f"/det/audio/{nome}.mp3"


async def gerar_audios():
    import edge_tts
    os.makedirs(AUDIO, exist_ok=True)
    for nome, (texto, voz) in AUDIOS.items():
        dst = os.path.join(AUDIO, nome + ".mp3")
        if os.path.exists(dst):
            continue
        for tentativa in range(6):
            try:
                await edge_tts.Communicate(texto, voz, rate="-5%").save(dst)
                print("♪", nome, flush=True)
                break
            except Exception as e:  # o serviço às vezes falha (NoAudioReceived)
                if os.path.exists(dst):
                    os.remove(dst)
                await asyncio.sleep(3 * (tentativa + 1))
        else:
            raise SystemExit("falhou: " + nome)


def main():
    banco = {}

    # Read and Select: cada palavra é um item
    rs = []
    for nivel in C.RS:
        for real, falsa in C.RS[nivel] + CX.RS.get(nivel, []):
            rs.append(dict(id=hid("rs", real), palavra=real, real=True, nivel=nivel))
            rs.append(dict(id=hid("rs", falsa + "*"), palavra=falsa, real=False, nivel=nivel))
    for nivel in CN.RS:
        for real, falsa in CN.RS[nivel]:
            rs.append(dict(id=hid("rs", real), palavra=real, real=True, nivel=nivel))
            rs.append(dict(id=hid("rs", falsa + "*"), palavra=falsa, real=False, nivel=nivel))
    for w in C.RS_INVENTADAS:
        rs.append(dict(id=hid("rs", w + "*"), palavra=w, real=False, nivel="B1"))
    banco["rs"] = rs

    banco["fib"] = ler_fib() + [fib_de(t, nivel, "Everyday" if nivel == "A2" else "Advanced")
                                for nivel, lista in CN.FIB.items() for t in lista]
    banco["rc"] = ler_rc() + [dict(id=hid("rc", txt), nivel=nivel, tema=tema, partes=rc_tokens(ctest(txt)))
                              for nivel, tema, txt in CN.RC]
    banco["ir"] = [ir_de(d) for d in CC.IR + C.IR_NOVOS + CX.IR]

    lt = []
    for i, (nivel, frase) in enumerate(CC.LT + C.LT_NOVOS + CX.LT + CN.LT):
        i_d = hid("lt", frase)
        lt.append(dict(id=i_d, nivel=nivel, frase=frase, audio=audio(i_d, frase, VOZES_LT[i % len(VOZES_LT)])))
    banco["lt"] = lt

    il = []
    for d in CC.IL + C.IL_NOVOS + CX.IL:
        turnos = []
        for k, (fala, ops) in enumerate(d["turnos"]):
            o, certa = embaralha(f"{d['id']}-{k}", ops)
            turnos.append(dict(fala=fala, audio=audio(f"{d['id']}-{k + 1}", fala, d["voz"]), opcoes=o, certa=certa))
        il.append(dict(id=d["id"], nivel=d["nivel"], cenario=d["cenario"], falante=d["falante"],
                       intro=audio(f"{d['id']}-0", d["intro"], d["voz"]), introTexto=d["intro"],
                       completar=rc_tokens(d["completar"]), turnos=turnos, modelo=d["modelo"]))
    banco["il"] = il

    creditos = json.load(open(os.path.join(AQUI, "fotos-creditos.json")))
    banco["fotos"] = [dict(id=f"foto-{n}", arquivo=f"/det/fotos/{n}.jpg", credito=creditos[n]) for n in C.FOTOS + CX.FOTOS]
    banco["iw"] = [dict(id=hid("iw", p), pergunta=p, seguimento=s) for p, s in C.IW + CX.IW]
    banco["rts"] = [dict(id=hid("rts", t), tema=t, pontos=p) for t, p in C.RTS + CX.RTS]
    banco["is"] = [dict(id=f"is-{n + 1}", perguntas=[dict(texto=q, audio=audio(f"is-{n + 1}-{k + 1}", q, "en-US-AndrewMultilingualNeural"))
                                                     for k, q in enumerate(bl)]) for n, bl in enumerate(C.IS + CX.IS)]
    banco["ws"] = [dict(id=hid("ws", p), pergunta=p) for p in C.WS + CX.WS]
    banco["ss"] = [dict(id=hid("ss", p), pergunta=p) for p in C.SS + CX.SS]

    ids = [x["id"] for k, v in banco.items() for x in v]
    import collections
    rep = [i for i, c in collections.Counter(ids).items() if c > 1]
    assert not rep, f"id repetido no banco: {rep}"

    os.makedirs(os.path.dirname(SAIDA), exist_ok=True)
    json.dump(banco, open(SAIDA, "w"), ensure_ascii=False, separators=(",", ":"))
    print({k: len(v) for k, v in banco.items()}, f"{os.path.getsize(SAIDA) // 1024} kB, {len(AUDIOS)} áudios")

    if "--audio" in sys.argv:
        asyncio.run(gerar_audios())


main()
