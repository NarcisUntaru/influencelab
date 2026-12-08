// Textele ghidului din aplicatie: un subiect pentru fiecare panou cu buton "?".
import T from './components/TopicLink.jsx';

const overview = (
  <>
    <p>
      InfluenceLab raspunde la trei intrebari despre o retea sociala (noduri = persoane, muchii =
      relatii):
    </p>
    <ol>
      <li>
        <strong>Cum e structurata?</strong> Ce grupuri exista (<T to="communities">comunitati</T>)
        si cine le leaga (nodurile-punte).
      </li>
      <li>
        <strong>Cine e influent?</strong> Masurat cu 12 <T to="indicators">indicatori</T>, fiecare
        privind altfel importanta unui nod.
      </li>
      <li>
        <strong>Se confirma influenta in practica?</strong> Prin <T to="simulation">simulari</T>:
        pornim o „epidemie” sau o informatie dintr-un nod si masuram cat de departe ajunge.
      </li>
    </ol>
    <h3>Firul de lucru</h3>
    <ol>
      <li>
        Modul <strong>Analiza</strong>: alegi <T to="network">reteaua</T>, citesti{' '}
        <T to="stats">statisticile</T>, gasesti <T to="communities">comunitatile</T> si compari
        nodurile dupa <T to="indicators">indicatori</T> (tab-ul Indicatori sau click pe un nod).
      </li>
      <li>
        Modul <strong>Simulare</strong>: alegi <T to="seeds">nodurile de start</T>, rulezi{' '}
        <T to="simulation">SIR sau IC</T> si urmaresti <T to="simResult">rezultatul</T>.
      </li>
      <li>
        Modul <strong>Experimente</strong>: <T to="maximize">maximizarea influentei</T> (cei mai
        buni k „influenceri”), <T to="attack">atac si robustete</T> (care noduri tin reteaua unita)
        si <T to="kendall">corelatia indicatorilor cu raspandirea</T> (care indicator merita
        folosit).
      </li>
    </ol>
    <h3>Cum functioneaza tehnic</h3>
    <p>
      Interfata (React) trimite cereri catre un server (FastAPI + NetworkX) care face calculele si
      raspunde cu rezultatele. Indicatorii si comunitatile se pastreaza in cache, deci a doua oara
      apar instant. Calculele lungi ruleaza ca <strong>joburi</strong>: vezi progresul si le poti
      anula.
    </p>
    <h3>Reproductibilitate</h3>
    <p>
      Tot ce e aleator (Louvain, simularile, atacul aleator) are un <strong>seed</strong> vizibil.
      Acelasi seed da exact acelasi rezultat, deci orice figura poate fi refacuta.
    </p>
    <p className="muted">
      Butoanele „?” din fiecare panou deschid direct subiectul potrivit. Toate subiectele sunt in
      lista din stanga.
    </p>
  </>
);

const network = (
  <>
    <p>Reteaua analizata. Poti alege un set inclus sau incarca una proprie.</p>
    <h3>Seturile incluse</h3>
    <dl>
      <dt>Zachary Karate Club (34 noduri, 78 muchii)</dt>
      <dd>
        Membrii unui club de karate, cu muchie intre cei care se intalneau si in afara clubului.
        Clubul s-a rupt in doua, in jurul instructorului (nodul 0) si al presedintelui (nodul 33).
        Este reteaua folosita in Tema A.
      </dd>
      <dt>Les Miserables (77 noduri)</dt>
      <dd>Personajele romanului lui Hugo, cu muchie intre cele care apar in aceeasi scena.</dd>
      <dt>Familiile florentine (15 noduri)</dt>
      <dd>
        Casatoriile dintre familiile din Florenta Renasterii; exemplul clasic pentru ascensiunea
        familiei Medici prin pozitia de intermediar.
      </dd>
    </dl>
    <h3>Fisier CSV propriu</h3>
    <ul>
      <li>
        o muchie pe linie: <code>source,target</code> sau <code>source,target,weight</code>;
        separator virgula, punct si virgula sau tab;
      </li>
      <li>prima linie poate fi un antet (este detectat automat);</li>
      <li>muchiile sunt neorientate: A,B si B,A sunt aceeasi muchie;</li>
      <li>limite: 5.000 de noduri, 50.000 de muchii, 5 MB.</li>
    </ul>
    <p>
      Dupa incarcare primesti <strong>avertismente</strong> (nu erori) pentru bucle (A,A),
      eliminate, muchii duplicate, comasate, ponderi, citite dar ignorate (toate calculele sunt pe
      graful neponderat), si mai multe componente separate.
    </p>
    <h3>Desenul</h3>
    <p>
      Pozitiile nodurilor sunt calculate pe server. Pentru componentele mici se foloseste
      Kamada-Kawai: nodurile apropiate in retea ajung apropiate si pe ecran. Pentru cele mari se
      foloseste un model cu arcuri si forte (spring layout). Componentele separate sunt asezate pe
      randuri. Poti face zoom, muta vederea, trage noduri si da click pe un nod pentru detalii.
      Butonul PNG salveaza imaginea.
    </p>
  </>
);

const stats = (
  <>
    <p>Cifrele care descriu reteaua ca intreg. In paranteza: valorile pentru Karate Club.</p>
    <dl>
      <dt>Noduri (n)</dt>
      <dd>Cati actori sunt in retea (34).</dd>
      <dt>Muchii (m)</dt>
      <dd>Cate legaturi sunt (78).</dd>
      <dt>Densitate</dt>
      <dd>
        Ce fractie din toate legaturile posibile exista: m / (n(n−1)/2). 1 inseamna ca toti se
        cunosc cu toti. Retelele sociale reale sunt rare (0.139 la Karate, adica aproximativ 14%).
      </dd>
      <dt>Grad mediu</dt>
      <dd>Cati vecini are in medie un nod: 2m / n (4.59).</dd>
      <dt>Clustering mediu</dt>
      <dd>
        Media, pe noduri, a probabilitatii ca doi vecini ai unui nod sa fie si ei vecini („prietenii
        prietenilor mei sunt si ai mei”). Este mare in retelele sociale (0.571), aproape de 0 intr-o
        retea aleatoare de aceeasi densitate.
      </dd>
      <dt>Distanta medie</dt>
      <dd>
        In cati pasi ajungi in medie de la un nod la altul pe drumul cel mai scurt (2.408). O
        valoare mica, chiar in retele mari, este fenomenul de „lume mica”.
      </dd>
      <dt>Diametru</dt>
      <dd>Cea mai mare distanta dintre doua noduri (5).</dd>
      <dt>Componente conexe</dt>
      <dd>
        In cate bucati separate (fara nicio legatura intre ele) se imparte reteaua (1). Daca sunt
        mai multe, distanta medie si diametrul se calculeaza pe cea mai mare, numita componenta
        gigant.
      </dd>
    </dl>
    <p className="muted">
      Pe retele mari (peste 1.500 de noduri), distanta medie si diametrul sunt estimate pe un
      esantion de noduri; panoul spune cand se intampla asta.
    </p>
  </>
);

const communities = (
  <>
    <p>
      O <strong>comunitate</strong> este un grup de noduri cu multe legaturi intre ele si putine
      spre restul retelei: un grup de prieteni, un departament, o tabara. Fiecare comunitate are o
      culoare pe graf.
    </p>
    <h3>Algoritmii</h3>
    <dl>
      <dt>Louvain (implicit)</dt>
      <dd>
        Porneste cu fiecare nod in comunitatea lui. Muta nodurile in comunitatea vecina care creste
        cel mai mult modularitatea Q. Cand nu mai castiga nimic, strange fiecare comunitate intr-un
        singur nod si o ia de la capat. Este rapid si da rezultate bune. Ordinea in care trece prin
        noduri este aleatoare, de aceea are seed: pe Karate, seed 3 da 4 comunitati cu Q = 0.419, ca
        in Tema A.
      </dd>
      <dt>Propagarea etichetelor</dt>
      <dd>
        Fiecare nod primeste o eticheta unica. Pe rand, fiecare nod adopta eticheta cea mai
        frecventa printre vecini, pana cand nu se mai schimba nimic. Nodurile cu aceeasi eticheta
        formeaza o comunitate. Este foarte rapid, dar rezultatul variaza mai mult de la un seed la
        altul.
      </dd>
      <dt>Girvan-Newman</dt>
      <dd>
        Sterge pe rand muchia cu cea mai mare intermediere (puntea prin care trec cele mai multe
        drumuri minime). Reteaua se rupe treptat in bucati; se pastreaza impartirea cu Q maxim. Este
        determinist (nu are seed), dar lent, deci e permis doar pana la 400 de muchii.
      </dd>
    </dl>
    <h3>Parametrii si rezultatele</h3>
    <dl>
      <dt>Modularitatea Q</dt>
      <dd>
        Cat de buna e impartirea: fractia muchiilor din interiorul comunitatilor minus fractia
        asteptata intr-o retea aleatoare cu aceleasi grade. Q ≈ 0 inseamna ca nu exista structura;
        peste aproximativ 0.3, comunitatile sunt clare; maximul teoretic e sub 1.
      </dd>
      <dt>Rezolutie (doar Louvain)</dt>
      <dd>
        Lupa prin care se cauta comunitati: peste 1 da comunitati mai multe si mai mici, sub 1 da
        mai putine si mai mari. Valoarea standard e 1.
      </dd>
      <dt>Seed</dt>
      <dd>Fixeaza ordinea aleatoare; alt seed poate da o impartire putin diferita.</dd>
      <dt>Vc si nodurile-punte</dt>
      <dd>
        Vc(v) este numarul de comunitati distincte din vecinatatea lui v, nodul insusi inclus. Vc =
        1 inseamna un nod din interiorul unei comunitati. <strong>Vc ≥ 3</strong> inseamna ca nodul
        atinge cel putin alte doua comunitati. Il numim punte si il incercuim pe graf. Puntile duc
        informatia dintre grupuri, deci au o influenta pe care gradul nu o vede.
      </dd>
    </dl>
  </>
);

const metric = (name, def, intuition) => (
  <>
    <dt>{name}</dt>
    <dd>
      {def}
      {intuition && (
        <>
          <br />
          <span className="muted">{intuition}</span>
        </>
      )}
    </dd>
  </>
);

const indicators = (
  <>
    <p>
      Fiecare indicator incearca sa spuna cat de important e un nod, dar fiecare priveste altfel
      problema. Pentru toti, mai mult inseamna mai influent, cu o singura exceptie: constrangerea
      Burt.
    </p>
    <h3>Locali (se uita doar la vecinatate)</h3>
    <dl>
      {metric(
        'Grad',
        'Numarul de vecini.',
        '„Cati prieteni am.” Cel mai simplu indicator si adesea surprinzator de bun.',
      )}
      {metric(
        'Grad extins',
        'Gradul nodului plus suma gradelor vecinilor.',
        '„Cati prieteni am si cat de conectati sunt ei.” Vede doi pasi in jur.',
      )}
      {metric(
        'Coeficient de clustering',
        'Fractia perechilor de vecini care sunt si ei conectati intre ei (intre 0 si 1).',
        'Mare inseamna un cerc inchis, in care toti se cunosc. Atentie: clustering mare inseamna de obicei influenta MICA, pentru ca informatia se invarte in acelasi grup.',
      )}
    </dl>
    <h3>Pe drumuri (pozitia in retea)</h3>
    <dl>
      {metric(
        'Intermediere (betweenness)',
        'Fractia drumurilor minime dintre doua alte noduri care trec prin nod.',
        '„Cat trafic trece prin mine.” Mare pentru brokeri si intermediari. In Karate, nodul 0 e pe locul 1. Peste 1.500 de noduri e aproximata (marcata cu *).',
      )}
      {metric(
        'Apropiere (closeness)',
        '1 / distanta medie de la nod la toate celelalte.',
        '„Cat de repede ajung la oricine.” Mare in centrul retelei.',
      )}
    </dl>
    <h3>Recursivi („esti important daca vecinii tai sunt importanti”)</h3>
    <dl>
      {metric(
        'Vector propriu (eigenvector)',
        'Scorul fiecarui nod e proportional cu suma scorurilor vecinilor (vectorul propriu principal al matricei de adiacenta).',
        'Prieteni cu oameni importanti. Tinde sa se concentreze in zona cea mai densa.',
      )}
      {metric(
        'Katz',
        'Numara toate drumurile care pleaca din nod, de orice lungime, dar un drum de lungime L conteaza doar alpha la puterea L; aici alpha = 0.8 / lambda_max (lambda_max = cea mai mare valoare proprie).',
        'Ca vectorul propriu, dar fiecare nod primeste un scor de baza; legaturile apropiate conteaza mult, cele departate putin.',
      )}
      {metric(
        'PageRank',
        'Un „surfer” merge aleator pe muchii, iar cu probabilitatea 15% sare intr-un nod oarecare (alpha = 0.85). Scorul este fractia de timp petrecuta in nod.',
        'Algoritmul initial al Google.',
      )}
      {metric(
        'LeaderRank',
        'Ca PageRank, dar fara salt: se adauga un nod artificial „ground”, legat in ambele sensuri de toate nodurile; la final, scorul lui se imparte egal intre noduri.',
        'Nu are niciun parametru de ales si, in literatura, prezice raspandirea mai bine decat PageRank.',
      )}
    </dl>
    <h3>De structura</h3>
    <dl>
      {metric(
        'k-shell (k-core)',
        'Se elimina repetat nodurile cu grad 1, apoi cele cu grad 2 si tot asa. Indicele este etapa in care a fost eliminat nodul.',
        '„Cat de adanc in nucleul retelei sunt.” Din nucleul dens, o epidemie se raspandeste cel mai bine (Kitsak et al., 2010).',
      )}
      {metric(
        'Constrangerea Burt',
        'Cat de mult vecinii tai sunt legati si intre ei, adica cat de redundante sunt legaturile tale.',
        'Aici o valoare MICA e buna: legi oameni care altfel nu s-ar cunoaste („gauri structurale”). La „Marime nod dupa”, nodurile mari au constrangere mica.',
      )}
      {metric(
        'Vc',
        <>
          Numarul de comunitati din vecinatatea nodului (vezi <T to="communities">Comunitati</T>).
        </>,
        'Influenta dintre grupuri.',
      )}
    </dl>
    <h3>Unde ii gasesti</h3>
    <ul>
      <li>
        tab-ul <strong>Indicatori</strong>: toate nodurile, sortabile dupa orice coloana (click pe
        antet), cu export CSV;
      </li>
      <li>
        <T to="node">panoul nodului</T>: valorile si locul nodului in fiecare clasament;
      </li>
      <li>
        <T to="sizeBy">Marime nod dupa</T>: nodurile se deseneaza proportional cu un indicator.
      </li>
    </ul>
    <p>
      Care indicator e cel mai bun? Raspunsul vine din experimentul{' '}
      <T to="kendall">Indicatori vs. raspandire</T>.
    </p>
  </>
);

const sizeBy = (
  <>
    <p>
      Alege un <T to="indicators">indicator</T>: fiecare nod se deseneaza cu o marime proportionala
      cu valoarea lui, astfel incat nodurile influente sar in ochi. Culoarea ramane cea a
      comunitatii.
    </p>
    <ul>
      <li>Grad sau PageRank: liderii locali (pe Karate, 0 si 33).</li>
      <li>Intermediere: intermediarii dintre grupuri.</li>
      <li>
        Constrangere Burt: scara e intoarsa, deci nodurile mari au constrangere mica (gauri
        structurale).
      </li>
    </ul>
    <p className="muted">
      Pe retele mari, toate nodurile sunt micsorate proportional, ca sa nu se suprapuna.
    </p>
  </>
);

const node = (
  <>
    <p>Apare cand dai click pe un nod (in graf, in tabel sau intr-o lista).</p>
    <dl>
      <dt>Comunitate si Vc</dt>
      <dd>
        In ce <T to="communities">comunitate</T> e nodul si cate comunitati atinge. Vc ≥ 3 inseamna
        punte.
      </dd>
      <dt>Indicatori: valoare si loc</dt>
      <dd>
        Valoarea fiecarui <T to="indicators">indicator</T> si <strong>locul</strong> nodului in
        clasament (1/34 = cel mai influent din 34). Locul e mai usor de comparat decat valoarea,
        pentru ca indicatorii au scari diferite. La constrangerea Burt, locul 1 inseamna
        constrangerea cea mai mica.
      </dd>
      <dt>Vecini</dt>
      <dd>Click pe un vecin ca sa treci la el.</dd>
      <dt>In modul Simulare</dt>
      <dd>Apare si probabilitatea ca nodul sa fie atins in simulari.</dd>
    </dl>
  </>
);

const simulation = (
  <>
    <p>
      <T to="indicators">Indicatorii</T> sunt doar predictii. Simularea arata ce se intampla cand
      ceva chiar se raspandeste prin retea.
    </p>
    <h3>SIR: modelul unei epidemii</h3>
    <p>
      Fiecare nod e <strong>S</strong> (susceptibil), <strong>I</strong> (infectat) sau{' '}
      <strong>R</strong> (recuperat, nu mai poate fi infectat). La fiecare pas, fiecare infectat isi
      infecteaza fiecare vecin susceptibil cu probabilitatea <strong>beta</strong>, apoi se
      recupereaza cu probabilitatea <strong>gamma</strong>. Simularea se opreste cand nu mai exista
      infectati.
    </p>
    <ul>
      <li>beta mare inseamna o boala sau un zvon foarte contagios;</li>
      <li>
        gamma mare inseamna ca un nod ramane putin timp contagios (gamma = 1: o singura runda);
      </li>
      <li>raportul beta/gamma conteaza mai mult decat fiecare valoare in parte.</li>
    </ul>
    <h3>IC (Independent Cascade): raspandirea unei informatii</h3>
    <p>
      Un nod abia activat are <strong>o singura sansa</strong> sa-si activeze fiecare vecin inactiv,
      cu probabilitatea <strong>p</strong>; apoi nu mai incearca. Este modelul clasic pentru
      marketingul viral si cel folosit la <T to="maximize">maximizarea influentei</T>. Este
      echivalent cu SIR cu gamma = 1.
    </p>
    <h3>Pragul epidemic beta_c</h3>
    <p>
      beta_c = ⟨k⟩ / (⟨k²⟩ − ⟨k⟩), unde ⟨k⟩ e gradul mediu si ⟨k²⟩ media patratelor gradelor. Sub
      prag, epidemia se stinge repede; peste prag, poate atinge o mare parte din retea. Retelele cu
      cativa noduri foarte conectati au prag mic. Panoul arata unde e beta fata de beta_c.
    </p>
    <h3>Rulari Monte Carlo si seed</h3>
    <p>
      O singura rulare e un accident: zarul poate cadea bine sau rau. De aceea se repeta simularea
      (de exemplu de 200 de ori) cu acelasi start si se afiseaza media. Seed-ul face rularile
      reproductibile. Fiecare simulare se opreste dupa cel mult 100 de pasi.
    </p>
  </>
);

const seeds = (
  <>
    <p>De unde porneste raspandirea: „pacientii zero” sau primii care afla informatia.</p>
    <ul>
      <li>
        <strong>Click pe graf</strong>: adaugi un nod; al doilea click il scoate.
      </li>
      <li>
        <strong>Primele k dupa un indicator</strong>: alege automat cele mai bune k noduri dupa
        indicatorul ales. Asa vezi direct daca indicatorul alege noduri care raspandesc bine.
      </li>
      <li>X pe un nod din lista il scoate; „Sterge tot” goleste lista.</li>
    </ul>
    <p>
      Experiment simplu pe Karate: pornesti din nodul 33 (central), fixezi rezultatul pentru
      comparatie, apoi pornesti din nodul 16 (periferic). In medie, din 33 sunt atinsi aproximativ
      75% din noduri, iar din 16 aproximativ 35% (beta = 0.2, gamma = 0.3).
    </p>
  </>
);

const simResult = (
  <>
    <dl>
      <dt>Infectati (activati) in total</dt>
      <dd>
        Media, pe toate rularile Monte Carlo, a numarului de noduri atinse vreodata (si nodurile de
        start sunt numarate), ± abaterea standard. O abatere mare inseamna ca rezultatul depinde
        mult de noroc: uneori epidemia moare la inceput, alteori explodeaza.
      </dd>
      <dt>Fractie din retea</dt>
      <dd>Aceeasi medie, ca procent din numarul de noduri.</dd>
      <dt>Rularea animata</dt>
      <dd>
        Una dintre rulari (cea cu seed-ul ales), redata pas cu pas pe graf. Butoanele de sub graf o
        pornesc, o opresc si o muta cate un pas; poti trage si de cursor.
      </dd>
      <dt>Curbele</dt>
      <dd>
        Graficul de sub retea arata media pe rulari a numarului de noduri S, I si R la fiecare pas.
        Linia verticala este pasul afisat pe graf.
      </dd>
      <dt>Colorarea nodurilor</dt>
      <dd>
        „Starea la pasul t” coloreaza nodurile dupa starea lor in rularea animata. „Probabilitatea
        de a fi atins” arata, pentru fiecare nod, in ce fractie din rulari a fost atins: de la gri
        deschis (rar) la rosu inchis (aproape mereu).
      </dd>
      <dt>Fixeaza pentru comparatie</dt>
      <dd>
        Pastreaza curba simularii curente (punctata) ca sa o compari cu urmatoarea simulare, de
        exemplu cu alte noduri de start sau alt beta.
      </dd>
      <dt>Export JSON</dt>
      <dd>Toate datele simularii, cu parametrii si seed-ul, ca sa poata fi refacuta.</dd>
    </dl>
  </>
);

const maximize = (
  <>
    <p>
      Intrebarea: daca poti alege <strong>k</strong> noduri de start (de exemplu cei k influenceri
      care primesc produsul gratuit), care sunt cei mai buni, astfel incat in modelul{' '}
      <T to="simulation">IC</T> sa fie activati cat mai multi? Rezultatul este curba{' '}
      <strong>sigma(k)</strong>: cate noduri sunt activate in medie cu k seminte.
    </p>
    <h3>Metodele comparate</h3>
    <dl>
      <dt>Greedy (Monte Carlo)</dt>
      <dd>
        Adauga pe rand nodul care creste cel mai mult sigma, estimat prin simulari. Are o garantie
        matematica: rezultatul e cel putin aproximativ 63% (1 − 1/e) din optim. Foloseste
        optimizarea <strong>CELF</strong>: castigul adus de un nod doar scade pe masura ce adaugi
        altele (submodularitate), deci nu reevalueaza pe toata lumea la fiecare pas. Rezultatul e
        identic, dar mult mai rapid.
      </dd>
      <dt>DegreeDiscount</dt>
      <dd>
        Alege dupa grad, dar reduce gradul vecinilor nodurilor deja alese, ca sa nu aleaga noduri
        care se suprapun (formula lui Chen et al., 2009). Dureaza milisecunde si de obicei e foarte
        aproape de Greedy.
      </dd>
      <dt>Grad maxim / PageRank</dt>
      <dd>
        Primele k noduri dupa <T to="indicators">indicator</T>. E rapid, dar nodurile alese pot fi
        vecine intre ele si „consuma” aceeasi audienta.
      </dd>
      <dt>Aleator</dt>
      <dd>Punctul de referinta minim (linie punctata).</dd>
    </dl>
    <h3>Parametrii</h3>
    <dl>
      <dt>k</dt>
      <dd>Numarul maxim de seminte; curba se calculeaza pentru 1, 2, ..., k.</dd>
      <dt>p (IC)</dt>
      <dd>Probabilitatea de activare pe fiecare muchie.</dd>
      <dt>Rulari Greedy / rulari evaluare</dt>
      <dd>
        Cate simulari foloseste Greedy ca sa aleaga, respectiv cate simulari se folosesc la final ca
        sa evalueze corect toate metodele.
      </dd>
      <dt>Seed</dt>
      <dd>Pentru reproductibilitate.</dd>
    </dl>
    <p>
      In tabel vezi semintele alese (in ordinea alegerii) si sigma(k). Butonul{' '}
      <strong>Pe graf</strong> arata semintele pe retea. Calculul ruleaza ca job, cu progres si
      anulare.
    </p>
  </>
);

const attack = (
  <>
    <p>
      Intrebarea: daca elimini noduri pe rand (oameni care pleaca, servere care cad), cat de repede
      se rupe reteaua? Masura este <strong>componenta gigant</strong>: fractia de noduri din cea mai
      mare bucata ramasa conectata.
    </p>
    <h3>Strategiile</h3>
    <dl>
      <dt>Aleator</dt>
      <dd>Elimina noduri la intamplare; se face media pe mai multe rulari (linie punctata).</dd>
      <dt>Dupa un indicator (Intermediere, Grad, PageRank, k-shell)</dt>
      <dd>
        Elimina nodurile in ordinea clasamentului calculat o singura data, pe reteaua intreaga.
      </dd>
      <dt>Grad (recalculat)</dt>
      <dd>
        Dupa fiecare eliminare recalculeaza gradele si elimina urmatorul nod cu grad maxim. E un
        atac adaptiv, de obicei mai eficient.
      </dd>
    </dl>
    <h3>Cum citesti rezultatul</h3>
    <ul>
      <li>curba coboara mai repede: atacul e mai eficient, deci acele noduri sunt critice;</li>
      <li>
        <strong>aria de sub curba</strong> (media fractiei pe parcursul atacului) rezuma totul
        intr-un numar: mai mica = atac mai eficient;
      </li>
      <li>
        <strong>Pe graf</strong> si cursorul arata reteaua dupa fiecare eliminare: albastru e
        componenta gigant, gri restul, iar nodurile eliminate sunt estompate.
      </li>
    </ul>
    <p>
      Concluzia tipica: retelele sociale rezista bine la eliminari aleatoare, dar se rup repede cand
      sunt eliminate tintit nodurile centrale.
    </p>
  </>
);

const kendall = (
  <>
    <p>
      Intrebarea: <strong>care indicator prezice cel mai bine influenta reala</strong> a unui nod?
    </p>
    <h3>Cum se calculeaza</h3>
    <ol>
      <li>
        Pentru <strong>fiecare nod</strong> se simuleaza un <T to="simulation">SIR</T> pornit doar
        din el, cu gamma = 1 (fiecare infectat transmite o singura runda), de multe ori. Media
        nodurilor atinse este influenta „reala” a nodului.
      </li>
      <li>
        Simularea se face la trei valori: beta = 0.5, 1 si 1.5 × beta_c (sub prag, la prag, peste
        prag).
      </li>
      <li>
        Pentru fiecare indicator se calculeaza <strong>Kendall tau</strong> intre clasamentul dupa
        indicator si clasamentul dupa simulare.
      </li>
    </ol>
    <h3>Kendall tau</h3>
    <p>
      Se iau toate perechile de noduri (A, B). O pereche e „de acord” daca A e peste B si dupa
      indicator, si dupa simulare. tau = (perechi de acord − perechi in dezacord) / total, cu
      tratament pentru egalitati (varianta tau-b).
    </p>
    <ul>
      <li>tau = 1: indicatorul ordoneaza nodurile exact ca simularea;</li>
      <li>tau = 0: nicio legatura;</li>
      <li>tau negativ: ordine inversa (asa iese de obicei clustering-ul).</li>
    </ul>
    <p>
      Observatia tipica: sub prag conteaza vecinatatea apropiata, deci gradul merge bine; peste prag
      conteaza pozitia globala, deci k-shell, vectorul propriu si LeaderRank castiga teren. Graficul
      este echivalentul interactiv al Figurii 3 din Tema A.
    </p>
    <p className="muted">
      Calculul face multe simulari (noduri × rulari × 3), deci ruleaza ca job cu progres si anulare.
      Pe retele mari, numarul de rulari per nod e limitat.
    </p>
  </>
);

const exports = (
  <>
    <dl>
      <dt>PNG (pe graf)</dt>
      <dd>Imaginea retelei exact cum o vezi: culori, marimi, evidentieri.</dd>
      <dt>CSV (tab-ul Indicatori)</dt>
      <dd>
        Un rand pe nod: comunitate, Vc si toti indicatorii. Se deschide in Excel sau in Python.
      </dd>
      <dt>JSON (simulare si experimente)</dt>
      <dd>
        Rezultatele complete impreuna cu parametrii si seed-ul, ca sa poata fi reproduse sau
        analizate mai departe.
      </dd>
    </dl>
    <p>
      Pentru programatori: documentatia API (Swagger), din coltul din dreapta sus, descrie si
      permite testarea fiecarei rute a serverului.
    </p>
  </>
);

export const HELP_TOPICS = {
  overview: { title: 'Ce face aplicatia', body: overview },
  network: { title: 'Reteaua', body: network },
  stats: { title: 'Statistici', body: stats },
  communities: { title: 'Comunitati', body: communities },
  indicators: { title: 'Indicatori de influenta', body: indicators },
  sizeBy: { title: 'Marime nod dupa', body: sizeBy },
  node: { title: 'Panoul nodului', body: node },
  simulation: { title: 'Modele de raspandire', body: simulation },
  seeds: { title: 'Noduri de start', body: seeds },
  simResult: { title: 'Rezultatul simularii', body: simResult },
  maximize: { title: 'Maximizarea influentei', body: maximize },
  attack: { title: 'Atac si robustete', body: attack },
  kendall: { title: 'Indicatori vs. raspandire', body: kendall },
  exports: { title: 'Exporturi', body: exports },
};

export const HELP_GROUPS = [
  { title: 'General', topics: ['overview', 'exports'] },
  { title: 'Analiza', topics: ['network', 'stats', 'communities', 'indicators', 'sizeBy', 'node'] },
  { title: 'Simulare', topics: ['simulation', 'seeds', 'simResult'] },
  { title: 'Experimente', topics: ['maximize', 'attack', 'kendall'] },
];
