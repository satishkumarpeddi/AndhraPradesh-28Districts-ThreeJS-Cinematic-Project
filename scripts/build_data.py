import re, json, base64, io, os
from PIL import Image
R='assets/textures/places/'
paras=[p.strip() for p in open('assets/audio/narration_te.txt',encoding='utf8').read().split('\n\n') if p.strip()]
def split_s(p): return [x.strip() for x in re.split(r'(?<=[.!?…])\s+',p) if x.strip()]
EN_D=["In Alluri Sitharama Raju district, Araku Valley and Borra Caves are famed for natural beauty.","In Anakapalli district, Bojjannakonda and Etikoppaka toys are special attractions.","In Ananthapuramu district, Gooty Fort and Thimmamma Marrimanu are worth seeing.","In Annamayya district, Horsley Hills and Gurramkonda Fort are famous.","In Bapatla district, Suryalanka and Vodarevu beaches attract tourists.","In Chittoor district, there are the Kanipakam Vinayaka temple and Koundinya Wildlife Sanctuary.","In Konaseema district, Antarvedi and Dindi Backwaters are special attractions.","In East Godavari district, Dowleswaram Barrage and the Rajamahendravaram Godavari bank are famous.","In Eluru district, Kolleru Lake and Dwaraka Tirumala are worth seeing.","In Guntur district, there are Undavalli Caves, Mangalagiri temple and Kondaveedu Fort.","In Kakinada district, Coringa Wildlife Sanctuary and Hope Island are special.","In Krishna district, Manginapudi Beach and Hamsaladeevi are famous.","In Kurnool district, Konda Reddy Burj and Orvakal Rock Garden are worth seeing.","In Markapuram district, Cumbum tank and Bhairavakona are famous.","In Nandyal district, there are Belum Caves, Ahobilam and Mahanandi.","In NTR district, Kanaka Durga temple, Kondapalli Fort and Bhavani Island are special attractions.","In Palnadu district, Nagarjunakonda, Ethipothala Falls and Kotappakonda are famous.","In Parvathipuram Manyam district, Thotapalli Barrage and Eastern Ghats scenery impress.","In the Polavaram area, Papikondalu and Maredumilli forests are special attractions.","In Prakasam district, there are Kothapatnam Beach and the Chandavaram Buddhist site.","In Nellore district, Mypadu Beach and Nelapattu Bird Sanctuary are famous.","In Sri Sathya Sai district, Puttaparthi and Lepakshi are worth seeing.","In Srikakulam district, there are Arasavalli Sun Temple, Srikurmam and Kalingapatnam Beach.","In Tirupati district, Tirumala, Srikalahasti, Chandragiri Fort and Silathoranam are famous.","In Visakhapatnam, there are RK Beach, Kailasagiri, Submarine Museum and Yarada Beach.","In Vizianagaram district, Vizianagaram Fort, Bobbili Fort and Ramatheertham are famous.","In West Godavari district, there are Palakollu Ksheerarama, Bhimavaram Somarama and Perupalem Beach.","In YSR Kadapa district, Gandikota, Vontimitta and Pushpagiri are famous."]
EN_O=["This is the speciality of our Andhra Pradesh!","Every district has a beauty, every place an experience.","Let us get to know our state…","Let us protect our heritage!","If you are from Andhra Pradesh too, give this video a like to tell the world our state's greatness!","Tell your district name in the comments!"]
EN_I=["Andhra Pradesh – 28 districts, famous places","Every district in Andhra Pradesh has a speciality.","Natural beauty, historic structures, temples, seashores…","There are so many places to see in our state.","So let us see the famous places of the 28 districts once!"]
# name, short, lat, lon, folder, [(label,key,img,type)]
D=[
("అల్లూరి సీతారామరాజు","అల్లూరి సీతారామరాజు",18.25,82.75,"alluri sitharama raju district",[("అరకు లోయ","అరకు","araku-valley.jpg","valley"),("బొర్రా గుహలు","బొర్రా","borra-caves.jpg","cave")]),
("అనకాపల్లి","అనకాపల్లి",17.68,82.95,"Anakapalli District",[("బొజ్జన్నకొండ","బొజ్జన్నకొండ","Bojjannakonda.jpg","stupa"),("ఏటికొప్పాక బొమ్మలు","ఏటికొప్పాక","Etikoppaka Wooden Toys.jpg","toys")]),
("అనంతపురం","అనంతపురం",14.7,77.6,"Anantapur District",[("గుత్తి కోట","గుత్తి కోట","gooty-fort.jpg","fort"),("తిమ్మమ్మ మర్రిమాను","తిమ్మమ్మ","Thimmamma Marrimanu.jpg","banyan")]),
("అన్నమయ్య","అన్నమయ్య",13.95,78.9,"Annamayya",[("హార్సిలీ హిల్స్","హార్సిలీ","horsleyhills.webp","hills"),("గుర్రంకొండ కోట","గుర్రంకొండ","gurramkondafort.jpg","fort")]),
("బాపట్ల","బాపట్ల",15.95,80.3,"Bapatla",[("సూర్యలంక బీచ్","సూర్యలంక","suryalankabeach.jpg","beach"),("వాడరేవు బీచ్","వాడరేవు","vodarevubeach.jpg","beach")]),
("చిత్తూరు","చిత్తూరు",13.3,79.0,"Chittoor",[("కాణిపాకం ఆలయం","కాణిపాకం","Kanipakam Vinayaka Temple.jpg","temple"),("కౌండిన్య అభయారణ్యం","కౌండిన్య","Kaundinya Wildlife Sanctuary.jpg","forest")]),
("కోనసీమ","డా. బి.ఆర్. అంబేడ్కర్ కోనసీమ",16.6,81.95,"Konaseema",[("అంతర్వేది","అంతర్వేది","antarvedi.jpg","temple"),("దిండి బ్యాక్‌వాటర్స్","దిండి","dindibackwaters.jpg","backwater")]),
("తూర్పు గోదావరి","తూర్పు గోదావరి",17.05,81.8,"East Godavari",[("ధవళేశ్వరం బ్యారేజ్","ధవళేశ్వరం","Dowleswaram Barrage.jpg","barrage"),("గోదావరి తీరం","రాజమహేంద్రవరం","godavaririverfront.jpg","riverfront")]),
("ఏలూరు","ఏలూరు",16.8,81.15,"Eluru",[("కొల్లేరు సరస్సు","కొల్లేరు","kollerulake.jpg","lake"),("ద్వారకా తిరుమల","ద్వారకా","dwarakatirumala.jpg","temple")]),
("గుంటూరు","గుంటూరు",16.3,80.45,"Guntur",[("ఉండవల్లి గుహలు","ఉండవల్లి","undavalli-caves.jpg","cave"),("మంగళగిరి దేవాలయం","మంగళగిరి","mangalagiritemple.jpg","temple"),("కొండవీడు కోట","కొండవీడు","kondaveedufort.jpg","fort")]),
("కాకినాడ","కాకినాడ",17.0,82.2,"Kakinada",[("కోరింగ అభయారణ్యం","కోరింగ","Coringa Wildlife Sanctuary.jpg","mangrove"),("హోప్ ఐలాండ్","హోప్","Hope Island.jpg","island")]),
("కృష్ణా","కృష్ణా",16.2,81.0,"Krishna",[("మంగినపూడి బీచ్","మంగినపూడి","manginapudibeach.jpg","beach"),("హంసలదీవి","హంసలదీవి","hamsaladeevi.jpg","island")]),
("కర్నూలు","కర్నూలు",15.75,78.2,"Kurnool",[("కొండారెడ్డి బురుజు","కొండారెడ్డి","Konda Reddy Fort.jpg","tower"),("ఓర్వకల్లు రాక్ గార్డెన్","ఓర్వకల్లు","Orvakal Rock Garden.jpg","rocks")]),
("మార్కాపురం","మార్కాపురం",15.6,79.1,"Markapuram",[("కంభం చెరువు","కంభం","cumbumtank.jpg","lake"),("భైరవకోన","భైరవకోన","bhairavakona.jpg","cave")]),
("నంద్యాల","నంద్యాల",15.35,78.65,"Nandyal",[("బెలూం గుహలు","బెలూం","belumcaves.jpg","cave"),("అహోబిలం","అహోబిలం","ahobilam.jpg","temple"),("మహానంది","మహానంది","mahanandi.jpg","temple")]),
("ఎన్టీఆర్","ఎన్టీఆర్",16.65,80.6,"NTR",[("కనకదుర్గమ్మ ఆలయం","కనకదుర్గమ్మ","kanakadurgatemple.jpg","temple"),("కొండపల్లి కోట","కొండపల్లి","kondapallifort.jpg","fort"),("భవానీ ద్వీపం","భవానీ","bhavaniisland.jpg","island")]),
("పల్నాడు","పల్నాడు",16.3,79.8,"Palnadu",[("నాగార్జునకొండ","నాగార్జునకొండ","nagarjunakonda.jpg","island"),("ఎత్తిపోతల జలపాతం","ఎత్తిపోతల","ethipothalafalls.jpg","waterfall"),("కోటప్పకొండ","కోటప్పకొండ","kotappakonda.jpg","hilltemple")]),
("పార్వతీపురం మన్యం","పార్వతీపురం మన్యం",18.8,83.4,"Parvathipuram Manyam",[("తోటపల్లి బ్యారేజ్","తోటపల్లి","thotapallibarrage.jpg","barrage"),("తూర్పు కనుమలు","తూర్పు కనుమల","easternghatslandscapes.jpg","hills")]),
("పోలవరం","పోలవరం",17.55,81.55,"Polavaram",[("పాపికొండలు","పాపికొండలు","papikondalu.jpg","hills"),("మారేడుమిల్లి అడవులు","మారేడుమిల్లి","maredurnilliforests.jpg","forest")]),
("ప్రకాశం","ప్రకాశం",15.35,79.9,"Prakasam",[("కొత్తపట్నం బీచ్","కొత్తపట్నం","kothapatnam-beach.jpg","beach"),("చంద్రవరం బౌద్ధ క్షేత్రం","చంద్రవరం","chandavarambuddhistsite.jpg","stupa")]),
("నెల్లూరు","శ్రీ పొట్టి శ్రీరాములు నెల్లూరు",14.5,79.85,"Sri Potti Sriramulu Nellore",[("మైపాడు బీచ్","మైపాడు","mypadubeach.jpg","beach"),("నేలపట్టు పక్షులు","నేలపట్టు","nelapattubirdsanctuary.jpg","birds")]),
("శ్రీ సత్యసాయి","శ్రీ సత్యసాయి",14.15,77.85,"Sri Sathya Sai",[("పుట్టపర్తి","పుట్టపర్తి","puttaparthi.jpg","temple"),("లేపాక్షి","లేపాక్షి","lepakshi.jpg","temple")]),
("శ్రీకాకుళం","శ్రీకాకుళం",18.4,84.0,"Srikakulam",[("అరసవల్లి సూర్య దేవాలయం","అరసవల్లి","arasavallisuntemple.jpg","suntemple"),("శ్రీకూర్మం","శ్రీకూర్మం","srikurmamtemple.jpg","temple"),("కళింగపట్నం బీచ్","కళింగపట్నం","kalingapatnambench.jpg","beach")]),
("తిరుపతి","తిరుపతి",13.65,79.55,"Tirupati",[("తిరుమల","తిరుమల","tirumala.jpg","hilltemple"),("శ్రీకాళహస్తి","శ్రీకాళహస్తి","sirkalahastitemple.jpg","temple"),("చంద్రగిరి కోట","చంద్రగిరి","chandragirifort.jpg","fort"),("శిలాతోరణం","శిలాతోరణం","silathoranam.jpg","arch")]),
("విశాఖపట్నం","విశాఖపట్నం",17.85,83.1,"Visakhapatnam",[("ఆర్కే బీచ్","ఆర్కే","rkbeach.jpg","beach"),("కైలాసగిరి","కైలాసగిరి","kailasagiri.jpg","hilltemple"),("సబ్‌మెరైన్ మ్యూజియం","మ్యూజియం","submarinemuseum.jpg","submarine"),("యారాడ బీచ్","యారాడ","yaradabeach.jpg","beach")]),
("విజయనగరం","విజయనగరం",18.25,83.45,"Vizianagaram",[("విజయనగరం కోట","విజయనగరం కోట","vizianagaramfort.jpg","fort"),("బొబ్బిలి కోట","బొబ్బిలి","bobbilifort.jpg","fort"),("రామతీర్థం","రామతీర్థం","ramatheertham.jpg","hilltemple")]),
("పశ్చిమ గోదావరి","పశ్చిమ గోదావరి",16.55,81.55,"West Godavari",[("పాలకొల్లు క్షీరారామం","పాలకొల్లు","palakolluksheeraramatemple.jpg","temple"),("భీమవరం సోమారామం","భీమవరం","bhimavaramsomaramatmeple.jpg","temple"),("పెరుపాలెం బీచ్","పెరుపాలెం","perupalembeach.jpg","beach")]),
("వైఎస్సార్ కడప","వైఎస్సార్ కడప",14.5,78.8,"YSR Kadapa",[("గండికోట","గండికోట","gandikota.jpg","canyonfort"),("ఒంటిమిట్ట","ఒంటిమిట్ట","ontimitta.jpg","temple"),("పుష్పగిరి","పుష్పగిరి","pushpagiri.jpg","temple")]),
]
assert len(D)==28 and len(paras)==32
sents=[]  # (te,en,kind,di)
sents.append((paras[0],EN_I[0],'title',-1))
for i,s in enumerate(split_s(paras[1])): sents.append((s,EN_I[1+i],'intro',-1))
assert len(sents)==5
for i in range(28): sents.append((paras[2+i],EN_D[i],'district',i))
os_=split_s(paras[30])+split_s(paras[31])
assert len(os_)==6,os_
for i,s in enumerate(os_): sents.append((s,EN_O[i],'outro',-1))
def words(s): return len([w for w in s.split() if re.search(r'\w',w)])
# timing
NARR=134.4; INTRO=4.0   # INTRO = silent opening on the full-India map; the voice-over starts at INTRO
TAIL=2.5                # extra seconds after the last spoken word (comment list stays on screen)
import os
AL='assets/audio/voice_alignment.json'
if os.path.exists(AL):
    # real timings measured from assets/audio/voice.mp3 by scripts/align_voice.py
    al=json.load(open(AL)); assert len(al['sentences'])==len(sents)
    T=[(round(x['t0']+INTRO,2),round(x['t1']+INTRO,2)) for x in al['sentences']]
    NARR=al['length']; LEN=round(NARR+INTRO+TAIL,2)
else:
    LEN=NARR+INTRO; END=NARR-0.8
    t=0.6; raw=[]
    for te,en,k,d in sents:
        dur=words(te)/1.4; raw.append((t,t+dur)); t+=dur+0.35
    last=raw[-1][1]; f=END/last
    T=[(round(a*f+INTRO,2),round(b*f+INTRO,2)) for a,b in raw]
out_s=[]
for (te,en,k,d),(a,b) in zip(sents,T): out_s.append(dict(t0=a,t1=b,te=te,en=en,kind=k,di=d))
def img(folder,fn):
    im=Image.open(R+folder+'/'+fn).convert('RGB')
    im.thumbnail((640,640)); b=io.BytesIO(); im.save(b,'JPEG',quality=68,optimize=True)
    return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
dists=[]
for i,(nm,pill,lat,lon,folder,pl) in enumerate(D):
    s=out_s[5+i]['te']; places=[]
    for lab,key,fn,ty in pl:
        idx=s.find(key); assert idx>=0,(nm,key)
        places.append(dict(te=lab,frac=idx/len(s),img=img(folder,fn),type=ty))
    places[0]['frac']=0
    if os.path.exists(AL):   # snap each later place to the voice's pause just before its name is spoken
        s0,s1=out_s[5+i]['t0'],out_s[5+i]['t1']; dur=s1-s0
        for pl_ in places[1:]:
            pred=s0+pl_['frac']*dur
            cand=[b+INTRO for a,b in al['pauses'] if s0<b+INTRO<s1 and abs(b+INTRO-pred)<1.0]
            if cand:
                tt=min(cand,key=lambda b:abs(b-pred)); pl_['frac']=min(.95,(tt-s0+.3-.1)/dur)
    dists.append(dict(name=nm,pill=pill,lat=lat,lon=lon,places=places))
def b64(p): return base64.b64encode(open(p,'rb').read()).decode()
fp='assets/fonts/noto-sans-telugu-'
voice=('data:audio/mpeg;base64,'+b64('assets/audio/voice.mp3')) if os.path.exists('assets/audio/voice.mp3') else ''
data=dict(voice=voice,length=LEN,intro=INTRO,sentences=out_s,districts=dists,fontTe=b64(fp+'telugu-600-normal.woff2'),fontLa=b64(fp+'latin-600-normal.woff2'))
open('src/data.js','w').write('export default '+json.dumps(data,ensure_ascii=False))
print(len(json.dumps(data))/1e6,'MB', 'end',T[-1], 'sentences',len(out_s))
# deliverables
o='output/'
open(o+'voiceover_script_te.txt','w',encoding='utf8').write('\n\n'.join(p.strip() for p in paras)+'\n')
# EN script grouped like paragraphs
en_par=[EN_I[0],' '.join(EN_I[1:])]+EN_D+[' '.join(EN_O[:4]),' '.join(EN_O[4:])]
open(o+'voiceover_script_en.txt','w',encoding='utf8').write('\n\n'.join(en_par)+'\n')
json.dump([dict(t0=s['t0'],t1=s['t1'],te=s['te'],en=s['en']) for s in out_s],open(o+'voice_timing.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
def ts(x): h=int(x//3600);m=int(x%3600//60);sec=x%60;return f"{h:02d}:{m:02d}:{int(sec):02d},{int(round((sec%1)*1000)):03d}"
open(o+'voice_timing_te.srt','w',encoding='utf8').write('\n'.join(f"{i+1}\n{ts(s['t0'])} --> {ts(s['t1'])}\n{s['te']}\n" for i,s in enumerate(out_s)))
# storyboard
rows=["# Storyboard (sentence by sentence)\n","| # | time | says | on screen | camera | tag pill | value bar |","|---|---|---|---|---|---|---|"]
intro=["Title text 'ఆంధ్రప్రదేశ్ · 28 జిల్లాలు'; whole coloured state map rises from the Bay of Bengal","Whole map lit, glow pulses sweep across all districts","4 teaser models pop up one by one: valley (nature), fort (history), temple, beach","28 map pins pop in one after another over every district","Pins stay, map colours drain to grey; counter climbs to 28"]
cam_i=["low aerial from sea, rising","high overview, slow orbit","overview, orbit other side","wider, higher","swoop toward Alluri Sitharama Raju"]
vb=["0 → 28 (title)","","","0 → 28 pins","28"]
for i,s in enumerate(out_s):
    if s['kind'] in('title','intro'):
        j=i; on=intro[j]; cam=cam_i[j]; tag=', '.join(['ప్రకృతి','చరిత్ర','దేవాలయాలు','సముద్ర తీరాలు']) if j==2 else ''; v=vb[j]
    elif s['kind']=='district':
        d=dists[s['di']]; on=f"District {s['di']+1} lit on map; models pop up: "+', '.join(p['type']+' ('+p['te']+')' for p in d['places'])+"; user photo card for each place in narration order"
        cam=f"hop from previous district (arc), then orbit; look shifts between places"; tag=', '.join(p['te'] for p in d['places']); v=f"{s['di']+1} / 28 (+ district name pill)"
    else:
        o2=["All models bounce in a wave; state-wide orbit","Photo conveyor (2 rows) of all 65 photos","Photo conveyor continues; camera rising","Top-down full-state view, golden glow on all districts","End card: beating heart + like prompt","Comment bubble + all 28 district names in a grid"][i-33]
        on=o2; cam="wide pull-back, rising to top-down"; tag=''; v='28 / 28'
    rows.append(f"| {i+1} | {s['t0']:.1f}–{s['t1']:.1f} | {s['en'][:60]} | {on} | {cam} | {tag} | {v} |")
open(o+'storyboard_table.md','w',encoding='utf8').write('\n'.join(rows)+'\n')
