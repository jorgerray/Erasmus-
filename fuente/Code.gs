/**
 * Buscador Erasmus+ FP — Cursos y Job Shadowing
 * Google Apps Script · Web App
 *
 * Qué hace:
 *   - Consulta en vivo los catálogos de organizadoras que publican API JSON (WordPress).
 *   - Mantiene un directorio de entidades de acogida con su TIPO:
 *     universidad / instituto / intermediaria / organizadora de cursos.
 *
 * Despliegue: Implementar > Nueva implementación > Aplicación web
 *             Ejecutar como: yo · Acceso: cualquiera (o cualquiera con cuenta)
 */

// ---------------------------------------------------------------------------
// 1. TIPOS DE ENTIDAD
// ---------------------------------------------------------------------------
// 5. FICHAS VERIFICADAS DE LOS DOSIERES POR PAÍS (104 entidades)
// Fuente: dosieres de revisión documental, 8 nov 2026. Contacto contrastado.
var DOSIERES = [
  {p:"Malta",n:"MCAST",d:"Mechanical / Auto / Aviation",t:"instituto",o:"El directorio oficial identifica la unidad Institute of Engineering & Transport (Mechanical/Auto/Aviation) y publica su contacto; no constituye por sí mismo una oferta de acogida Erasmus ni confirma plazas, duración o empresa . •",m:"Conservar como unidad técnica del mismo MCAST; coordinar solicitud con oficina Erasmus y aclarar si se…",e:["ime@mcast.edu.mt"],w:"https://mcast.edu.mt",f:1},
  {p:"Malta",n:"MCAST",d:"Electrical & Electronics",t:"instituto",o:"El directorio oficial identifica la unidad Institute of Engineering & Transport (Electrical & Electronics) y publica su contacto; no constituye por sí mismo una oferta de acogida Erasmus ni confirma plazas ni módulos de una…",m:"Conservar como unidad técnica, no como socio independiente; pedir taller, nivel y recepción por la oficina…",e:["eei@mcast.edu.mt"],w:"https://mcast.edu.mt",f:2},
  {p:"Malta",n:"MCAST",d:"Building & Construction / Institute of…",t:"instituto",o:"El directorio distingue Institute of Engineering & Transport (Building & Construction) de Institute of the Trades y publica contactos separados; debe concretarse cuál recibirá la movilidad y ejecutará sus actividades . •",m:"Separar dos unidades y sus contactos; concretar qué centro ejecutará la actividad de instalaciones,…",e:["ibce@mcast.edu.mt", "itr@mcast.edu.mt"],w:"https://mcast.edu.mt",f:3},
  {p:"Malta",n:"MCAST",d:"Erasmus+ Projects and Mobility Office",t:"instituto",o:"Coordina proyectos Erasmus+ KA1 y KA2, movilidades de estudio y prácticas para estudiantes, y oportunidades de formación para personal . No se especifican cursos técnicos ni movilidad entrante explícita . •",m:"Usar como puerta de entrada institucional para todas las unidades MCAST; no contar una ficha adicional como…",e:["information@mcast.edu.mt"],w:"https://mcast.edu.mt",f:4},
  {p:"Malta",n:"MCAST Gateway to Industry (MG2i)",d:"",t:"instituto",o:"Ofrece cursos a medida para la actualización y formación continua de empleados, en campos como ciencias aplicadas, agricultura, acuicultura, negocios, artes creativas, ingeniería, servicios comunitarios e IICT . No se publica una…",m:"Tratar como formación a medida/comercial; no presuponer que un curso corto sea actividad Erasmus ni que su…",e:["shortcourses@mcast.edu.mt"],w:"https://mcast.edu.mt",f:5},
  {p:"Malta",n:"University of Malta",d:"International Office",t:"universidad",o:"La página publica información para estudiantes internacionales (incoming) y menciona Erasmus+, intercambios internacionales salientes e internships internacionales (outgoing) . No especifica una oferta técnica concreta ni plazas…",m:"Conservar international@um.edu.mt para consulta HED; exigir departamento, perfil de CFGS, modalidad y…",e:["international@um.edu.mt", "info@um.edu.mt"],w:"https://um.edu.mt",f:6},
  {p:"Malta",n:"Training Opportunities in Malta Limited",d:"",t:"intermediaria",o:"Publica programas de formación sobre competencias digitales y lingüísticas, empleabilidad y emprendimiento, y aprendizaje basado en el trabajo . Erasmus+: ofrece acoger movilidades de alumnado y personal (entrantes) . No se…",m:"Explorar su acogida publicada de alumnado y personal; pedir correspondencia con familia técnica y confirmar…",e:[],f:7},
  {p:"Malta",n:"Malta Vocational",d:"",t:"instituto",o:"Oferta publicada para movilidades entrantes en Malta: prácticas laborales adaptadas a perfiles y objetivos, alojamiento, traslados, orientación, seguimiento, documentación, apoyo de transporte local y actividades culturales;…",m:"Primera ronda para intermediación de prácticas; pedir empresa técnica nominativa, tareas, tutor y duración…",e:["communication@mvcentre.org"],f:8},
  {p:"Malta",n:"Alpha School of English",d:"",t:"instituto",o:"Publica formación Erasmus+ para personal educativo y un curso de Job Shadowing Placement (Primary, Secondary & EFL), en Malta: oferta incoming . No hay evidencia de movilidad outgoing . El calendario anuncia cursos de 5 días y…",m:"Reclasificar como formación educativa e idiomas; el job shadowing escolar publicado no acredita prácticas de…",e:["support@alphaschoolmalta.com", "info@alphaschoolmalta.com"],w:"https://alphaschoolmalta.com",f:9},
  {p:"Malta",n:"Stage Malta",d:"",t:"intermediaria",o:"Publica prácticas profesionales y work placement . También enumera study tours, staff mobility, delegations, trade visits, youth exchange y cursos de idiomas . No especifica perfiles técnicos ni distingue si las ofertas son para…",m:"Explorar prácticas solo con propuesta industrial concreta; pedir contacto de movilidad y empresa anfitriona y…",e:["internship@stagemalta.org"],f:10},
  {p:"Malta",n:"Piktalent",d:"destino Malta",t:"intermediaria",o:"Organiza y gestiona prácticas Erasmus+ VET en Malta para alumnado de centros europeos: movilidad entrante a Malta . Publica sectores de iGaming y fintech, finanzas y negocios, y turismo y hostelería; ofrece intermediación con…",m:"Prioridad secundaria para las seis familias: en la página revisada predominan servicios, finanzas, iGaming y…",e:["info@piktalent.com"],w:"https://piktalent.com",f:11},
  {p:"Malta",n:"ETI Malta",d:"",t:"instituto",o:"Publica cursos de formación docente (CLIL, formación en inglés, TIC en el aula, metodologías de enseñanza y desarrollo profesional) y formación en comunicación empresarial . Indica que sus cursos de formación docente son…",m:"Conservar para digitalización, CLIL y metodologías de personal; no contar como formación industrial de…",e:[],w:"https://etimalta.com",f:12},
  {p:"Malta",n:"Malta Facilities Management Academy and Consultancy (MFMAC)",d:"",t:"instituto",o:"MFMAC publica formación en gestión de instalaciones, salud y seguridad, inmobiliaria y empresa . Incluye un BSc en Facilities Management (180 ECTS) y cursos MQF 5 de salud y seguridad laboral (10 ECTS cada uno), entre otros . •",m:"Conservar para explorar instalaciones y formación técnica; el correo nominal del dossier no queda revalidado…",e:["karl.attard@mfmac.org"],f:13},
  {p:"Malta",n:"The Malta Chamber",d:"",t:"intermediaria",o:"No consta oferta técnica o Erasmus publicada ni información sobre movilidad incoming u outgoing en las páginas recuperadas . •",m:"Usar para localizar empresas y redes; no contar como una plaza receptora ni como proveedor Erasmus ya…",e:["info@maltachamber.org.mt"],w:"https://maltachamber.org.mt",f:14},
  {p:"Malta",n:"Learning Works",d:"",t:"intermediaria",o:"Publica cursos en salud y atención social, gestión, hostelería, deporte y ocio, idiomas, construcción y otras áreas . No consta oferta Erasmus ni se distinguen modalidades incoming/outgoing . •",m:"Consultar módulos técnicos concretos y acogida; su catálogo multisectorial no acredita por sí solo duración…",e:["info@learningworks.edu.mt"],f:15},
  {p:"Polonia",n:"Edu-IT Erasmus Poland",d:"",t:"intermediaria",o:"Publica prácticas laborales y formación en distintos sectores, así como job shadowing para docentes . Incoming: afirma acoger y organizar prácticas para estudiantes extranjeros y de toda Europa, además de actividades para centros…",m:"Primera ronda VET para acogida y job shadowing; exigir especialidad, sede y empresa o taller concreto .…",e:["erasmus@edu-it.com.pl"],f:1},
  {p:"Polonia",n:"Futurum",d:"",t:"intermediaria",o:"Publica oferta Erasmus+ de educación y formación profesional (VET): prácticas en empresas, instituciones públicas, ONG o centros de formación; observación laboral y cursos/formaciones . Para estudiantes describe movilidad al…",m:"Consultar acogida entrante real; no reutilizar sus duraciones de web como norma Erasmus vigente,…",e:["futurum@futurum.com.pl"],f:2},
  {p:"Polonia",n:"Aviva Poland",d:"",t:"intermediaria",o:"Prácticas profesionales Erasmus+ en Polonia en áreas como automatización y mecatrónica, IT, química, construcción, logística, turismo y veterinaria . También publica acompañamiento, tutoría, visitas de estudio para docentes y…",m:"Primera ronda por automatización y mecatrónica expresamente publicadas; confirmar empresa, tareas y nivel de…",e:["erasmus@avivapoland.com"],f:3},
  {p:"Polonia",n:"EU Mobility",d:"",t:"intermediaria",o:"La página de Polonia indica «More information soon» . Contacto ofrece implementar proyectos Erasmus+ con la entidad, sin describir oferta técnica ni especificar movilidades incoming u outgoing; . •",m:"Corregir la localización de contacto a Dąbrowa Górnicza; la página de Polonia con “More information soon” no…",e:["info@eumobility.pl"],f:4},
  {p:"Polonia",n:"Piktalent",d:"destino Polonia",t:"intermediaria",o:"Publica prácticas Erasmus+ VET/KA1 en Polonia para centros de formación profesional europeos . Piktalent coordina empresas anfitrionas, alojamiento, seguros, apoyo y documentación . Es movilidad hacia Polonia para los…",m:"Explorar como intermediario único, con empresa industrial y presupuesto desglosado; la franja publicada no…",e:["info@piktalent.com"],w:"https://piktalent.com",f:5},
  {p:"Polonia",n:"Erasmus Krakow",d:"",t:"intermediaria",o:"Prácticas presenciales en Cracovia en turismo, hostelería, gastronomía, ferrocarril, silvicultura, horticultura, agricultura, logística, TI, electricidad, electrónica, economía, cerrajería y soldadura, entre otros campos . La…",m:"Primera ronda por electricidad, electrónica y soldadura publicadas; confirmar duración y contacto por canal…",e:["info@erasmuskrakow.eu"],f:6},
  {p:"Polonia",n:"Warsaw University of Technology / Politechnika Warszawska",d:"",t:"universidad",o:"Publica Erasmus+ para estudiantes entrantes; estudios y prácticas, movilidad de personal y cooperación KA171 con países socios . También menciona asociaciones estratégicas y desarrollo de capacidades . No detalla oferta técnica…",m:"Conservar incoming.erasmus@pw.edu.pl; solicitar aceptación de CFGS y actividad de prácticas o proyecto, no…",e:["incoming.erasmus@pw.edu.pl", "erasmus@pw.edu.pl"],f:7},
  {p:"Polonia",n:"Wrocław University of Science and Technology / PWr",d:"",t:"universidad",o:"La página presenta facultades y áreas técnicas, pero no publica una oferta Erasmus ni información sobre movilidad entrante o saliente . •",m:"Conservar como candidato HED; no tratar la forma polaca y la inglesa del nombre como entidades diferentes ni…",e:["erasmus@pwr.edu.pl"],f:8},
  {p:"Polonia",n:"Gdańsk University of Technology",d:"",t:"universidad",o:"La página publica Erasmus+ para estudiantes incoming . No especifica disciplinas, cursos técnicos ni plazas . En la página de contacto se menciona Erasmus+ outgoing para estudiantes (estudios y prácticas), como función del…",m:"Conservar Erasmus incoming; pedir departamento, nivel e itinerario y no convertir la página de contacto en…",e:["erasmus@pg.edu.pl", "katarzyna.mikolajczyk@pg.edu.pl"],w:"https://pg.edu.pl",f:9},
  {p:"Polonia",n:"Poznan University of Technology",d:"",t:"universidad",o:"Incoming: página Erasmus para estudiantes entrantes e información de movilidad; no especifica plazas . Outgoing: prácticas Erasmus 2025/2026 para estudiantes o graduados de PUT; no se describe un área técnica concreta . •",m:"Separar incoming de la página de prácticas outgoing; los 2–12 meses para alumnos propios no prueban acogida…",e:["incoming@put.poznan.pl", "outgoing@put.poznan.pl"],w:"https://put.poznan.pl",f:10},
  {p:"Polonia",n:"Cracow University of Technology",d:"",t:"universidad",o:"No se identifica una oferta técnica ni una convocatoria Erasmus publicada, ni se distingue movilidad incoming/outgoing . La página de Welcome Point describe apoyo a miembros internacionales de la comunidad académica, pero…",m:"Conservar iro@pk.edu.pl; no usar una página de pruebas que se declara no oficial para condiciones de acogida…",e:["iro@pk.edu.pl", "welcome@pk.edu.pl"],w:"https://pk.edu.pl",f:11},
  {p:"Polonia",n:"Lodz University of Technology",d:"",t:"universidad",o:"Incoming: Full Time Studies, Exchange students, Traineeship, Double Degree Programme y EPS (European Project Semester) . No se aporta oferta outgoing . •",m:"Interesante por publicar una vía incoming de traineeship; confirmar supervisor, contenido y admisión de CFGS…",e:["cwm@adm.p.lodz.pl", "incoming@info.p.lodz.pl"],w:"https://p.lodz.pl",f:12},
  {p:"Polonia",n:"Warmia–Mazury ZDZ",d:"",t:"instituto",o:"Publica más de 100 cursos y formación práctica, incluidos soldadura, operación de maquinaria, conducción, cualificaciones energéticas, seguridad laboral y formación audiovisual . Menciona participación en iniciativas financiadas…",m:"Consultar acogida para soldadura, maquinaria o cualificaciones energéticas; un catálogo técnico no confirma…",e:["kontakt@wmzdz.pl"],f:13},
  {p:"Polonia",n:"WorldSkills Poland",d:"",t:"intermediaria",o:"Publica concursos SkillsPoland, EuroSkills y WorldSkills para promover habilidades profesionales, con participación de jóvenes y colaboración con empleadores . No se publica una oferta Erasmus de formación o movilidad, ni se…",m:"Usar para red de expertos y derivación sectorial; no computar como plaza de formación en empresa . •",e:["worldskillspoland@frse.org.pl", "filip.kosno@frse.org.pl"],f:14},
  {p:"Polonia",n:"FRSE",d:"Agencia Nacional Erasmus+",t:"intermediaria",o:"La página presenta información sobre Erasmus+ en educación superior: movilidad de estudiantes y personal, cooperación institucional y oportunidades internacionales . Incluye movilidad outgoing e incoming, también con países no…",m:"Mantener como organismo de orientación y búsqueda de socios, separado de las entidades anfitrionas . •",e:["kontakt@erasmusplus.org.pl", "he@erasmusplus.org.pl"],w:"https://frse.org.pl",f:15},
  {p:"Italia",n:"UNISER Mobility",d:"",t:"intermediaria",o:"Organiza movilidades Erasmus+ llave en mano en formación profesional . OUTGOING: la web informa que envía estudiantes y docentes al extranjero . Publica opciones de prácticas, visitas de estudio y preparatorias, cursos de…",m:"Conservar como organizador; solicitar expresamente acogida entrante en Italia y empresa técnica concreta, no…",e:["segreteria@uniser.net"],w:"https://uniser.net",f:1},
  {p:"Italia",n:"IFOM",d:"",t:"intermediaria",o:"Publica prácticas Erasmus+ para alumnado VET en Italia, en sectores como hostelería, logística, informática, mecánica, salud y agricultura . Incoming: acoge alumnado y ofrece coordinación de prácticas en empresas de Bologna,…",m:"Primera ronda para prácticas VET; pedir perfiles de mecánica y empresa nominativa, fechas de 60–70 días o…",e:["p.walacik@ifom.info", "office@ifom.info"],w:"https://ifom.eu",f:2},
  {p:"Italia",n:"CEIPES ETS",d:"",t:"intermediaria",o:"Incoming: organiza en Palermo prácticas VET, formación, job shadowing, talleres y visitas de estudio para participantes internacionales; incluye búsqueda de prácticas y apoyo . También publica prácticas extracurriculares y…",m:"Primera ronda para movilidad VET y observación profesional; diferenciar prácticas técnicas en empresas de…",e:["hr@ceipes.org", "info@ceipes.org"],w:"https://ceipes.org",f:3},
  {p:"Italia",n:"FORTES",d:"",t:"intermediaria",o:"Publica apoyo Erasmus+ para estudiantes, aprendices, recién graduados y personal escolar, con prácticas y formación mediante organizaciones anfitrionas extranjeras: movilidad saliente desde Italia . También organiza prácticas y…",m:"Primera ronda para explorar acogida en Vicenza; condicionar la selección a tareas industriales y empresa, no…",e:["info@fortes.it"],f:4},
  {p:"Italia",n:"EProjectConsult",d:"",t:"intermediaria",o:"Oferta publicada de movilidad incoming en Sicilia: prácticas Erasmus+ en arquitectura y diseño, administración y contabilidad, veterinaria y salud, TIC e ingeniería eléctrica, hostelería, cuidados, construcción, peluquería y…",m:"Primera ronda para mecánica o electricidad; concretar empresa, equipos, tutor y ciudad dentro de Sicilia . •",e:["info@eprojectconsult.com"],w:"https://eprojectconsult.com",f:5},
  {p:"Italia",n:"Sistema Turismo (ETN)",d:"",t:"intermediaria",o:"Publica servicios Erasmus+: prácticas laborales, cursos de desarrollo docente, seminarios y talleres, visitas profesionales, cursos de idiomas, gestión de proyectos, seguimiento ECVET, difusión, informes y certificados . También…",m:"Conservar como intermediario; no descartar por el nombre turístico, pero exigir empresa y tareas de vuestras…",e:["info@sistematurismo.it", "ascoli@sistematurismo.it"],f:6},
  {p:"Italia",n:"ITS Academy Meccatronico Veneto",d:"",t:"instituto",o:"Formación técnica en automatización y sistemas mecatrónicos, informática para la industria 4.0, diseño y tecnologías de materiales e innovación de procesos y productos mecánicos . Erasmus+: se documentan movilidades salientes de…",m:"Buen candidato de cooperación técnica; lo encontrado sobre Erasmus es principalmente saliente y no demuestra…",e:["info@itsmeccatronico.it", "ctoniolo@itsmeccatronico.it"],w:"https://itsmeccatronico.it",f:7},
  {p:"Italia",n:"ITS Academy Aerospazio/Meccatronica Piemonte",d:"",t:"instituto",o:"Erasmus+ de prácticas en el extranjero para estudiantes actualmente matriculados . Oferta de movilidad saliente; no se especifican plazas ni formación técnica concreta . La página indica que esperan renovar la carta ECHE, por lo…",m:"Consultar acogida y situación vigente de la ECHE; una frase de la página sobre renovación pendiente no…",e:["erasmus@its-aerospaziopiemonte.it", "segreteriafondazione@its-aerospaziopiemonte.it"],f:8},
  {p:"Italia",n:"ITS MAKER Academy",d:"",t:"instituto",o:"La página publica cursos post-diploma de dos años en mecánica, mecatrónica, automoción y packaging . Menciona experiencias Erasmus+ en el extranjero, incluidas prácticas y cursos de idiomas: oferta orientada a participantes…",m:"Conservar para cooperación técnica y docentes; sus cursos bienales no son una oferta de movilidad de 60–70…",e:["segreteria@itsmaker.it"],w:"https://itsmaker.it",f:9},
  {p:"Italia",n:"UniMORE",d:"Departamento de Ingeniería Enzo Ferrari",t:"universidad",o:"El departamento publica participación Erasmus para estudios y proyectos de tesis . Outgoing: informa acuerdos bilaterales activos y coordinadores por titulación . Incoming: identifica un coordinador Erasmus . No se indican plazas…",m:"Consultar proyecto aplicado o prácticas específicas; no convertir la estancia académica media publicada en…",e:["urp@unimore.it", "ini@unimore.it"],w:"https://unimore.it",f:10},
  {p:"Italia",n:"Politecnico di Torino",d:"",t:"universidad",o:"Movilidad académica entrante para estudiantes de universidades socias: pueden cursar parte de sus estudios en Politecnico di Torino y obtener créditos . La página menciona Erasmus+, programas de doble/titulación conjunta y…",m:"Dirigir la consulta a movilidad entrante y al departamento; exigir aceptación del perfil de ciclo superior y…",e:["incoming.students@polito.it", "erasmus.agreements@polito.it"],w:"https://polito.it",f:11},
  {p:"Italia",n:"Politecnico di Milano",d:"",t:"universidad",o:"La página recuperada confirma la participación institucional de Politecnico di Milano en Erasmus+ 2021/2027 y menciona su Erasmus Policy Statement . No publica una oferta técnica concreta ni especifica si se trata de movilidad…",m:"Mantener como socio HED potencial; no atribuirle un BIP, prácticas breves o admisión de CFGS sin convocatoria…",e:["exchange-leonardo@polimi.it", "international-dig@polimi.it"],w:"https://polimi.it",f:12},
  {p:"Italia",n:"Università di Bologna",d:"",t:"universidad",o:"Se publican contactos de movilidad para estudiantes incoming y outgoing, con información y aprobación de acuerdos de aprendizaje y reconocimiento de créditos . La página Erasmus+ describe movilidad de estudios para asistir a…",m:"Contactar la oficina del área adecuada; Ciencias no es automáticamente la oficina responsable de ingeniería o…",e:["mobility.sciences@unibo.it", "exchange.students@unibo.it"],w:"https://unibo.it",f:13},
  {p:"Italia",n:"Comau Academy",d:"",t:"instituto",o:"Formación en robótica educativa (sistemas e.DO y plataforma e.DO Experience), formación en soldadura robótica con realidad aumentada y Web Academy . No se publica una oferta Erasmus ni se especifican actividades Erasmus entrantes…",m:"Tratar como formación industrial comercial, no como plaza Erasmus; solicitar ficha de curso, sede y…",e:[],w:"https://comau.com",f:14},
  {p:"Italia",n:"CNOS-FAP",d:"",t:"instituto",o:"Publica formación profesional, orientación y actualización profesional . No se encontró en las páginas recuperadas una oferta Erasmus ni información de movilidad incoming/outgoing . •",m:"Conservar como puerta de entrada a una red; pedir centro local, especialidad, responsable y aceptación de la…",e:["segreteria.nazionale@cnos-fap.it"],w:"https://cnos-fap.it",f:15},
  {p:"Francia",n:"Pôles Formation UIMM",d:"",t:"instituto",o:"Formación y alternancia en oficios industriales: soldadura, automatización y robótica, mantenimiento, mecatrónica, entre otros; también formación continua . No se publica una oferta Erasmus ni movilidad entrante o saliente . •",m:"Sustituir la referencia nacional genérica por un polo regional concreto; Bretagne aporta un interlocutor de…",e:[],f:1},
  {p:"Francia",n:"AFPA",d:"",t:"instituto",o:"Publica formación profesional en más de 14 sectores, más de 900 módulos y formación 100 % a distancia . La fuente no publica una oferta Erasmus ni permite determinar movilidad entrante o saliente . •",m:"Conservar como red de formación técnica; pedir centro receptor y responsable de cooperación, no tratar sus…",e:["cooperation-internationale@afpa.fr"],w:"https://afpa.fr",f:2},
  {p:"Francia",n:"Arts et Métiers",d:"",t:"universidad",o:"Publica el programa Erasmus+: movilidad de estudiantes para estudios o prácticas, y de personal docente y administrativo . La página no concreta una oferta técnica ni permite determinar si la movilidad estudiantil es entrante o…",m:"Conservar los contactos Erasmus publicados; consultar aceptación de ciclo superior y proyecto técnico, porque…",e:["daniela.stelmaszyk@ensam.eu", "haby.sakho@ensam.eu"],w:"https://artsetmetiers.fr",f:3},
  {p:"Francia",n:"IUT1",d:"Université Grenoble Alpes",t:"universidad",o:"La página, en el directorio de movilidad de intercambio, lista técnicas audiovisuales y producción de medios, y química, en el tramo asociado a IUT1 . La oferta técnica completa no es verificable porque el contenido recuperado…",m:"Conservar la oficina internacional verificada y pedir departamento y catálogo vigente; no reconstruir…",e:["iut1.international@univ-grenoble-alpes.fr", "iut1.geii.chef-dep@univ-grenoble-alpes.fr"],f:4},
  {p:"Francia",n:"GRETA Paris Industrie Développement Durable",d:"",t:"instituto",o:"Formación técnica para adultos: entre otras, mantenimiento de vehículos, calderería, albañilería, AutoCAD y electricidad . La página recuperada no publica una oferta Erasmus ni indica movilidad entrante o saliente; no se infieren…",m:"Buen candidato de consulta técnica; separar módulos industriales a medida de cursos de titulación de cientos…",e:["contact@gpi2d.greta.fr", "elmire.mazu@gpi2d.greta.fr"],f:5},
  {p:"Francia",n:"INSA Lyon",d:"",t:"universidad",o:"Intercambio académico entrante: cursos en francés y/o inglés . El IST Semester ofrece estudios de ciencias de tecnologías de la información, con docencia 100% en inglés y cursos, proyecto de I+D en laboratorio y curso de francés…",m:"El intercambio académico publicado es semestral; pedir una vía distinta si se quieren 60–70 días o actividad…",e:[],w:"https://insa-lyon.fr",f:6},
  {p:"Francia",n:"Nantes Université / IUT de Nantes",d:"",t:"universidad",o:"Movilidad Erasmus y otros intercambios entrantes: solicitud, cursos para estudiantes de intercambio y Learning Agreement . Se menciona que la información del IUT de Nantes está en otra página, no recuperada . No hay oferta…",m:"Distinguir universidad y unidad receptora; pedir al IUT o departamento la aceptación, no asumir que el…",e:["international.accueil@univ-nantes.fr", "guichet.unique@univ-nantes.fr"],f:7},
  {p:"Francia",n:"GRETA CFA Lyon Métropole",d:"",t:"instituto",o:"Publica formación profesional del CAP a Bac+3 en múltiples sectores, entre ellos construcción, industria, servicios y administración . No se recuperó evidencia de oferta Erasmus ni de movilidad incoming u outgoing; esto no…",m:"Conservar para consulta a medida y job shadowing técnico; exigir centro, taller, agenda y recepción de…",e:["contact.greta.lyonmetropole@ac-lyon.fr"],f:8},
  {p:"Francia",n:"GRETA-CFA du Maine",d:"",t:"instituto",o:"Publica formación profesional en varios sectores, incluidas mantenimiento de parques eólicos y formaciones de seguridad . No se publica una oferta Erasmus ni se especifica movilidad incoming u outgoing . •",m:"Explorar especialmente mantenimiento y energía eólica; confirmar unidad de acogida y actividad presencial,…",e:["contactgreta-cfa.maine@ac-nantes.fr"],f:9},
  {p:"Francia",n:"Campus Énergie durable Île-de-France",d:"",t:"instituto",o:"La página describe ámbitos de formación, innovación e investigación: nuclear, energías renovables, sistemas energéticos y redes . No publica una oferta Erasmus ni distingue movilidades incoming/outgoing . •",m:"Conservar como red especializada para localizar socio energético; pedir establecimiento ejecutor, no tratar…",e:["cmq-idf@iledefrance.fr"],f:10},
  {p:"Francia",n:"Internships France (grupo Piktalent)",d:"",t:"intermediaria",o:"Publica movilidad Erasmus+ KA121/KA122, movilidad HEI y prácticas con servicio integral en Francia . La página no especifica si los flujos son incoming u outgoing, ni detalla especialidades técnicas o plazas . •",m:"Explorar intermediación con un pliego técnico; no contar sus marcas y páginas de destino como proveedores…",e:["hello@internships-france.com"],f:11},
  {p:"Francia",n:"ADICE",d:"",t:"intermediaria",o:"Publica programas de movilidad outgoing: voluntariado del Cuerpo Europeo de Solidaridad y ayuda humanitaria, Erasmus+ para jóvenes emprendedores y prácticas Erasmus VET . La página describe áreas de actividad; no confirma plazas…",m:"Bajar prioridad para recibir alumnado español en Francia: la evidencia revisada acredita principalmente envío…",e:["adice@adice.asso.fr"],w:"https://adice.asso.fr",f:12},
  {p:"Francia",n:"Eurocircle",d:"",t:"intermediaria",o:"No verificable; no hay información de oferta Erasmus recuperada. •",m:"Mantener en reserva hasta recuperar una fuente oficial accesible y contacto; un bloqueo de lectura no prueba…",e:["contact@eurocircle.info"],w:"https://eurocircle.org",f:13},
  {p:"Francia",n:"Ohlala Placements",d:"",t:"intermediaria",o:"Organiza y acompaña prácticas profesionales Erasmus+; se especializa en hostelería, restauración y peluquería, y también menciona otros sectores . Incoming: prácticas en Francia, en Nantes y alrededores . Outgoing: proyectos en…",m:"Bajar prioridad para las seis familias solicitadas: predomina hostelería, restauración y peluquería;…",e:[],w:"https://ohlalaplacements.com",f:14},
  {p:"Francia",n:"Agence Erasmus+ France / Éducation Formation",d:"",t:"intermediaria",o:"La agencia declara promover, implementar, gestionar y valorizar Erasmus+ en educación y formación . No se publica aquí una oferta técnica de movilidad ni plazas incoming/outgoing . •",m:"Mantener únicamente para orientación, búsqueda de socios y aclaraciones de programa, no como anfitrión de…",e:["promotion.superieur@agence-erasmus.fr", "contact@agence-erasmus.fr"],f:15},
  {p:"Alemania",n:"Festo Lernzentrum Saar",d:"",t:"instituto",o:"La web presenta formación continua, consultoría, seminarios y cursos; también menciona ofertas para particulares y empresas . No especifica oferta técnica Erasmus ni movilidades incoming/outgoing . •",m:"Primera ronda para formación técnica de personal; pedir ficha y duración exactas, pues un curso aislado de un…",e:["michael.fritz@festo.com", "andreas.conrad@festo.com"],w:"https://festo.com",f:1},
  {p:"Alemania",n:"Siemens SITRAIN Alemania",d:"",t:"instituto",o:"Formación en automatización industrial, accionamientos, CNC, control de procesos, comunicación industrial y otros temas Siemens . Publica formación presencial y online, pero las páginas recuperadas no indican oferta Erasmus ni…",m:"Primera ronda para automatización de personal, no para prácticas de alumnado; exigir curso y sede…",e:["sitrain.de@siemens.com"],w:"https://siemens.com",f:2},
  {p:"Alemania",n:"SKZ",d:"Das Kunststoff-Zentrum",t:"instituto",o:"Publica cursos, formación práctica y cualificaciones en plásticos y tecnologías de unión, además de investigación, ensayos y certificación . No se encontró oferta Erasmus publicada ni información que distinga movilidad incoming…",m:"Priorizar solo cuando plásticos, procesos o tecnologías de unión encajen con resultados de aprendizaje del…",e:["anmeldung@skz.de", "info@skz.de"],w:"https://skz.de",f:3},
  {p:"Alemania",n:"Bundesfachschule Kälte-Klima-Technik",d:"",t:"instituto",o:"Formación y perfeccionamiento en refrigeración y climatización; se publican itinerarios de Meister, Techniker, módulos y seminarios . No se indica oferta Erasmus ni movilidad incoming/outgoing . •",m:"Primera ronda para refrigeración y climatización; diferenciar sede de Leonberg y sede de Harztor, y pedir…",e:["bfs.mtl@bfs-kaelte-klima.de", "bfs.hzt@bfs-kaelte-klima.de"],f:4},
  {p:"Alemania",n:"BFE Oldenburg",d:"",t:"instituto",o:"Publica formación en electrotecnia e informática, incluidos cinco títulos de Meister y cursos/seminarios técnicos . La página menciona webinars y cursos online . No se documenta oferta Erasmus: incoming no consta; outgoing no…",m:"Primera ronda para electricidad e información técnica de personal; pedir programa de 2–10 días si se encuadra…",e:["info@bfe.de", "t.janssen@bfe.de"],w:"https://bfe.de",f:5},
  {p:"Alemania",n:"Bosch Service Training Center",d:"Plochingen",t:"instituto",o:"La página presenta formación continua técnica y comercial para talleres, con enfoque práctico y conocimientos de automoción (Kfz) . No detalla especialidades técnicas concretas . La institución indicada es Bosch Service Training…",m:"Actualizar la ruta de formación y centrar Alemania en Plochingen; Viena, también citada en la web, está en…",e:[],w:"https://bosch.com",f:6},
  {p:"Alemania",n:"Vitalis GmbH",d:"Gut Wehlitz",t:"intermediaria",o:"Vitalis declara coordinar proyectos Erasmus+ para recibir estudiantes y ofrece formación práctica presencial en centros de trabajo . Campos publicados: impresión 3D, administración y negocio digital, arquitectura, CAD/CNC,…",m:"Primera ronda para alumnado por oferta técnica receptora expresa; no mantener “Projekt Korrekt” como…",e:["info@gutwehlitz.com"],w:"https://gut-wehlitz.de",f:7},
  {p:"Alemania",n:"Handwerkskammer Koblenz",d:"",t:"instituto",o:"Publica asesoría y estancias formativas en el extranjero para aprendices y jóvenes titulados; menciona financiación Erasmus+ para Gesellen durante los 12 meses posteriores al examen final: movilidad saliente . La página alude a…",m:"Conservar a Petra Laudemann; normalizar la dirección pública ofuscada con --at-- como @, sin tratar esa…",e:["petra.laudemann@hwk-koblenz.de"],w:"https://hwk-koblenz.de",f:8},
  {p:"Alemania",n:"Handwerkskammer Dresden",d:"",t:"instituto",o:"La página describe prácticas internacionales organizadas y financiadas, apoyo para organizar estancias individuales y tramitar financiación, incluida Erasmus+ . OUTGOING: para aprendices, jóvenes profesionales y personal de…",m:"Explorar su red de empresas receptoras; solicitar empresa anfitriona y plan de aprendizaje, no una aceptación…",e:[],w:"https://hwk-dresden.de",f:9},
  {p:"Alemania",n:"Hochschule München",d:"",t:"universidad",o:"El International Office publica atención a estudiantes internacionales y áreas de movilidad entrante y saliente, incluida movilidad saliente Erasmus+ . También identifica cursos en inglés, pero no aporta aquí una oferta técnica o…",m:"Consultar HED o personal por facultad; sus rutas académicas no confirman estancias técnicas de 60–70 días…",e:[],w:"https://hm.edu",f:10},
  {p:"Alemania",n:"Technische Hochschule Rosenheim",d:"",t:"universidad",o:"Movilidad saliente: la página describe estancias de estudio, prácticas o escuelas de verano y enlaza el programa Erasmus+ . Movilidad entrante: intercambio o estancia corta, con cursos en inglés en Business y Technology; también…",m:"Priorizar consulta especializada de madera y construcción; no confundir grados completos o sesiones…",e:["international@th-rosenheim.de", "info@th-rosenheim.de"],w:"https://th-rosenheim.de",f:11},
  {p:"Alemania",n:"Hochschule Esslingen",d:"",t:"universidad",o:"Publica intercambio Erasmus+ entrante para estudiantes de universidades socias europeas, en todas las facultades . También describe Global y otros programas . La página permite elegir cursos regulares en alemán y/o inglés y…",m:"Conservar incoming@hs-esslingen.de; el intercambio regular es semestral, por lo que 60–70 días requieren otra…",e:["incoming@hs-esslingen.de"],w:"https://hs-esslingen.de",f:12},
  {p:"Alemania",n:"WorldSkills Germany",d:"",t:"intermediaria",o:"La web describe concursos profesionales nacionales e internacionales e iniciativas educativas . No publica una oferta Erasmus ni movilidades incoming/outgoing . La oferta descrita es de competencias profesionales, no una plaza…",m:"Mantener como red de expertos y demostraciones, no como anfitrión confirmado . FUENTES DE ESTA PÁGINA 21.…",e:["romer@worldskillsgermany.com", "lange@worldskillsgermany.com"],w:"https://worldskillsgermany.com",f:13},
  {p:"Alemania",n:"Nationale Agentur beim BIBB",d:"",t:"intermediaria",o:"Publica orientación y apoyo sobre financiación Erasmus+ en formación profesional y educación de adultos . La página menciona estancias en el extranjero y cooperación internacional, pero no especifica modalidades incoming/outgoing…",m:"Orientación VET y socios; usar el contacto general publicado y separar AusbildungWeltweit, que es otro…",e:["na@bibb.de", "helpna@bibb.de"],w:"https://bibb.de",f:14},
  {p:"Irlanda",n:"ADC College",d:"Dublín",t:"instituto",o:"Incoming: organiza proyectos Erasmus+ en Irlanda, prácticas laborales, traslados, alojamiento, orientación y mentoría . Ofrece cursos profesionales y de inglés para grupos de 10 o más estudiantes, sin coste durante la primera…",m:"Explorar acogida VET, condicionada a empresas técnicas nominativas; una primera semana de idiomas o formación…",e:["info@adccollege.eu"],f:1},
  {p:"Irlanda",n:"Career Training Internships",d:"Cork",t:"intermediaria",o:"Publica prácticas estructuradas y aprendizaje laboral supervisado en empresas anfitrionas locales, con preparación, mentoría y seguimiento . Se presenta como especialista en proyectos Erasmus+, ESF+, VETPro y ESL; la evidencia…",m:"Primera ronda para prácticas con empresas; exigir tareas de vuestras familias y evitar que una cartera…",e:["contact@careertraining.ie"],f:2},
  {p:"Irlanda",n:"Piktalent",d:"destino Irlanda",t:"intermediaria",o:"Organiza prácticas Erasmus+ KA1 VET en Irlanda para centros de formación europeos: búsqueda de empresas anfitrionas, alojamiento, seguro, apoyo local y documentación . Sectores publicados: tecnología y SaaS, farmacia y ciencias…",m:"Explorar solo con propuesta sectorial; pedir duración contractual única porque las páginas revisadas publican…",e:[],w:"https://piktalent.com",f:3},
  {p:"Irlanda",n:"EazyCity",d:"",t:"intermediaria",o:"Publica alojamiento, cursos de idiomas, prácticas, planes de empleo y estancias grupales; indica que acepta grupos Erasmus+ . No especifica una oferta técnica ni si los programas son incoming u outgoing . La página de atención al…",m:"Usar como apoyo o intermediación condicionada a empresa técnica; el plazo para confirmar una colocación no es…",e:["booking@eazycity.com", "cork@eazycity.com"],w:"https://eazycity.com",f:4},
  {p:"Irlanda",n:"Cork College of FET",d:"Douglas Street Campus",t:"instituto",o:"Erasmus+ KA1: estudiantes del centro realizan prácticas en otros países de la UE (saliente); estudiantes de centros asociados realizan prácticas en Cork y el campus acoge su estancia (entrante) . También participa en proyectos…",m:"Acogida de socios publicada; pedir especialidad y empresa antes de considerar cubierta una de las seis…",e:["derval.glavin@corketb.ie"],f:5},
  {p:"Irlanda",n:"Atlantic Technological University (ATU)",d:"",t:"universidad",o:"Incoming: acepta estudiantes Erasmus+ nominados por su universidad asociada; publica cursos por campus y exige 30 ECTS por semestre . Outgoing: ofrece a estudiantes ATU movilidad de estudios y prácticas Erasmus+ . La página…",m:"Conservar las coordinaciones por campus; no trasladar las reglas de prácticas de estudiantes ATU salientes a…",e:["erasmus.galwaymayo@atu.ie", "erasmus.donegal@atu.ie"],w:"https://atu.ie",f:6},
  {p:"Irlanda",n:"Munster Technological University (MTU)",d:"",t:"universidad",o:"La página presenta Erasmus+, pero no detalla una oferta técnica ni especifica movilidades incoming u outgoing . No se indican plazas . •",m:"Conservar como socio HED potencial; la información incoming debe contrastarse por campus y departamento, no…",e:["erasmuscork@mtu.ie", "infocork@mtu.ie"],w:"https://mtu.ie",f:7},
  {p:"Irlanda",n:"Technological University Dublin",d:"",t:"universidad",o:"La página publica un contacto de Study Abroad and Erasmus . No describe una oferta técnica, cursos, plazas ni condiciones Erasmus . No especifica movilidad incoming u outgoing . •",m:"Conservar el correo Erasmus publicado; confirmar unidad, modalidad y aceptación de CFGS, sin inferir…",e:["erasmus@tudublin.ie"],w:"https://tudublin.ie",f:8},
  {p:"Irlanda",n:"University College Cork (UCC)",d:"",t:"universidad",o:"Erasmus+ para prácticas/traineeships en el extranjero como parte de un programa de estudios: oferta saliente, no se acredita una oferta entrante . La persona estudiante debe conseguir la práctica; UCC no la organiza . La…",m:"La ruta revisada es de prácticas salientes y UCC indica que no las organiza; retirar esa ruta como prueba de…",e:["studyabroad@ucc.ie", "claremurphy@ucc.ie"],w:"https://ucc.ie",f:9},
  {p:"Irlanda",n:"Léargas",d:"",t:"intermediaria",o:"Publica que gestiona programas nacionales e internacionales, incluidos Erasmus+, el Cuerpo Europeo de Solidaridad y eTwinning, en educación de adultos, escolar, deporte, formación profesional y juventud . No se especifica una…",m:"Orientación VET, redes y búsqueda de socios; no computar como entidad receptora de prácticas . •",e:["info@leargas.ie"],w:"https://leargas.ie",f:10},
  {p:"Irlanda",n:"Higher Education Authority",d:"Erasmus+ Ireland HE",t:"intermediaria",o:"Información sobre Erasmus+ en educación superior; la página presenta intercambios de estudios y prácticas (traineeships) . Las experiencias descritas son de estudiantes irlandeses en el extranjero, es decir, movilidad saliente .…",m:"Orientación HED y normativa; no computar como centro receptor ni empresa . •",e:["erasmus@hea.ie"],w:"https://hea.ie",f:11},
  {p:"Irlanda",n:"SOLAS",d:"",t:"intermediaria",o:"no consta. •",m:"Mantener para orientación o derivación al sistema FET; si no se recupera contacto oficial, no usar el correo…",e:["info@solas.ie", "communications@solas.ie"],w:"https://solas.ie",f:12},
  {p:"Irlanda",n:"Education and Training Boards Ireland (ETBI)",d:"",t:"instituto",o:"La página publica la estrategia de internacionalización de ETBI y ETB FET, orientada a colaborar con socios internacionales y aprovechar programas de financiación . También enumera un taller de desarrollo de proyectos Erasmus+…",m:"Usar para derivación a campus concretos; la estrategia histórica 2022–2025 no acredita una plaza vigente . •",e:["info@etbi.ie"],w:"https://etbi.ie",f:13},
  {p:"Irlanda",n:"WorldSkills Ireland",d:"",t:"intermediaria",o:"La web describe una alianza que promueve competencias y aprendizajes, y anuncia el evento WorldSkills Ireland 2026, concurrente con Higher Options . No se publica una oferta Erasmus ni movilidad saliente o entrante en las páginas…",m:"Usar como red de expertos y competencias; el evento y sus organizadores no son una oferta de prácticas…",e:["info@worldskillsireland.ie", "info@eventhaus.ie"],w:"https://worldskillsireland.ie",f:14},
  {p:"Irlanda",n:"Cork College of FET",d:"Tramore Road Campus",t:"instituto",o:"La página describe Erasmus+ y oportunidades generales para que estudiantes vivan experiencias europeas, incluso de trabajo . Concreta recepción de estudiantes visitantes de centros asociados para prácticas laborales, talleres,…",m:"Acogida de centros socios publicada y contacto directo; pedir familia, instalaciones, nivel y programa antes…",e:["tramoreroadcampus@corketb.ie"],f:15},
  {p:"Portugal",n:"CENFIM",d:"",t:"instituto",o:"Publica formación para perfeccionar, actualizar o reciclar conocimientos y capacidades prácticas, y formación que permite obtener habilitaciones escolares en una profesión . No se especifican ofertas Erasmus incoming ni outgoing…",m:"Priorizar consulta técnica directa, pero mantener la acogida Erasmus pendiente; pedir núcleo formativo y…",e:["dir@cenfim.pt", "lisboa@cenfim.pt"],f:1},
  {p:"Portugal",n:"CINEL",d:"",t:"instituto",o:"La página recuperada no publica oferta técnica ni actividad Erasmus, entrante o saliente; no permite identificar plazas ni programa abierto . •",m:"Conservar los dos correos públicos; pedir unidad de acogida y actividad técnica compatible, sin equiparar el…",e:["cinel@cinel.pt", "geral.porto@cinel.pt"],w:"https://cinel.pt",f:2},
  {p:"Portugal",n:"Mobility Friends",d:"",t:"intermediaria",o:"Publica actividades de formación profesional y educativa, prácticas, job shadowing, cursos y movilidades Erasmus+ . La página documenta participantes de Suecia, Alemania y Polonia en Portugal (entrantes), y una movilidad de…",m:"Primera ronda para prácticas VET o job shadowing; pedir empresa industrial identificada y programa técnico,…",e:["info@mobilityfriends.org"],f:3},
  {p:"Portugal",n:"BragaMob / Braga Mobility Open",d:"",t:"intermediaria",o:"Movilidad entrante en Braga: prácticas Erasmus+ para estudiantes de FP en más de 30 campos, cursos y job shadowing para personal educativo, y proyectos escolares . Ofrece apoyo local, alojamiento, comidas, transporte, tutoría y…",m:"Primera ronda para prácticas breves o 60–70 días; la franja comercial publicada no acredita plazas ni…",e:["info@bragamobilityopen.com", "info@bragamob.eu"],f:4},
  {p:"Portugal",n:"Learning Together / SINERCONSULT",d:"",t:"intermediaria",o:"Cursos estructurados para docentes en Inteligencia artificial y competencias digitales, bienestar, inclusión, STEM, idiomas y metodologías pedagógicas; también anuncia prácticas VET y job shadowing . Oferta de acogida en Portugal, España y Polonia;…",m:"Priorizar para personal en digitalización o pedagogía STEM; no presentar la duración de cinco días como…",e:["learningtogether.eu@sinerconsult.pt"],w:"https://learning-together.eu",f:5},
  {p:"Portugal",n:"Happy Voc",d:"",t:"intermediaria",o:"Publica apoyo a proyectos, coordinación y evaluación; alojamiento, traslados, transporte y comidas; tutoría y seguimiento; prácticas, seminarios, visitas técnicas, job shadowing, cursos de idiomas y actividades socioculturales .…",m:"Explorar prácticas y observación profesional; seleccionar solo con propuesta técnica, tutor y empresa o…",e:["erasmus@happyvoc.com"],f:6},
  {p:"Portugal",n:"DNA Europe",d:"",t:"intermediaria",o:"Prácticas Erasmus+ KA1 para estudiantes VET en empresas de Lisboa, con alojamiento, traslados, apoyo local y documentación . La página describe movilidad entrante de estudiantes de Rumanía, Italia y Polonia; no publica oferta…",m:"Explorar prácticas VET en Lisboa; pedir cartera concreta de mecánica, instalaciones, electricidad o vehículo,…",e:["info@dnaeurope.org"],f:7},
  {p:"Portugal",n:"Associação CHECK-IN",d:"",t:"intermediaria",o:"Movilidad juvenil, intercambios, formación y voluntariado internacional mediante educación no formal . La página menciona Erasmus+ en una noticia, pero no publica una oferta concreta ni aclara si es saliente o entrante . FUENTES…",m:"Bajar de prioridad para prácticas industriales: educación no formal y juventud no equivalen a acogida técnica…",e:[],f:8},
  {p:"Portugal",n:"IEFP",d:"I.P",t:"instituto",o:"La página informa sobre canales de atención y acceso en línea a los servicios del IEFP . No publica una oferta técnica ni una actividad Erasmus, entrante o saliente . •",m:"Usar para localizar centros y especialidades; no computar el servicio nacional de atención como una empresa o…",e:[],w:"https://iefp.pt",f:9},
  {p:"Portugal",n:"SkillsPortugal / WorldSkills Portugal",d:"",t:"intermediaria",o:"Competiciones nacionales, europeas y mundiales en distintas profesiones, en las que jóvenes cualificados realizan productos, bienes o servicios evaluados por especialistas . La página no publica una oferta Erasmus ni actividades…",m:"Mantener para red sectorial, demostraciones y contactos de expertos, no como proveedor confirmado de…",e:["armando.carvalho@iefp.pt", "cdiogo@iefp.pt"],f:10},
  {p:"Portugal",n:"Instituto Superior Técnico",d:"Universidade de Lisboa",t:"universidad",o:"La página presenta programas de grado y programas de movilidad internacional, pero no identifica una oferta Erasmus específica ni aclara si es saliente o entrante . No publica plazas . FUENTES DE ESTA PÁGINA 9.…",m:"Explorar HED y personal por departamento; confirmar admisión de ciclo superior y modalidad, evitando asumir…",e:["erasmus@tecnico.ulisboa.pt", "internships@tecnico.ulisboa.pt"],w:"https://tecnico.ulisboa.pt",f:11},
  {p:"Portugal",n:"Universidade de Aveiro",d:"",t:"universidad",o:"La página recuperada no publica una oferta técnica ni actividades Erasmus entrantes o salientes . •",m:"Consultar oficina incoming y unidad técnica; no dar por verificado un programa de prácticas de 60–70 días a…",e:["incoming@ua.pt"],w:"https://ua.pt",f:12},
  {p:"Portugal",n:"Universidade de Leiria e Oeste (antes IPLeiria)",d:"",t:"universidad",o:"La página presenta oferta formativa general, pero no publica una oferta técnica concreta ni información Erasmus diferenciada para movilidad saliente o entrante . •",m:"Actualizar la denominación y conservar la trazabilidad de los dominios históricos; confirmar oficina y…",e:["geral@ulo.pt", "gmci@ipleiria.pt"],f:13},
  {p:"Portugal",n:"ISEP",d:"Instituto Superior de Engenharia do…",t:"universidad",o:"La web publica actividades y formación vinculadas a ingeniería, incluido un curso de Desarrollo de SPA con React y actividades de ingeniería química . Menciona una Welcome Week para integrar estudiantes en movilidad y un European…",m:"Consultar prácticas o proyecto aplicado y aceptación de CFGS; European Project Semester no significa estancia…",e:["mail@isep.ipp.pt"],w:"https://isep.ipp.pt",f:14},
  {p:"Portugal",n:"Instituto para o Ensino Superior / Erasmus+ Portugal",d:"",t:"intermediaria",o:"Información y gestión del Erasmus+ en educación y formación; actividades de formación y cooperación (TCA), apoyo a candidaturas de acreditación KA120 y reuniones de proyectos KA131-HED y KA171-HED . Se publican movilidades, sin…",m:"Usar para orientación y derivación; comprobar la unidad competente actual, no presentarlo como entidad…",e:["agencianacional@erasmusmais.pt"],f:15},
];

var TIPOS = {
  universidad:  { etiqueta: 'Universidad',            corto: 'UNIV' },
  instituto:    { etiqueta: 'Instituto público de FP', corto: 'INST' },
  intermediaria:{ etiqueta: 'Empresa intermediaria',   corto: 'INTERM' },
  organizadora: { etiqueta: 'Organizadora de cursos',  corto: 'CURSOS' }
};

// ---------------------------------------------------------------------------
// 2. DIRECTORIO DE ENTIDADES DE ACOGIDA (job shadowing)
//    Datos comprobados en la web de cada entidad o en el registro europeo.
// ---------------------------------------------------------------------------
var ENTIDADES = [
  {
    id: 'twin',
    nombre: 'Twin English Centre Dublin (Twin Group)',
    tipo: 'organizadora',
    pais: 'Irlanda',
    ciudad: 'Dublín',
    oid: '',
    web: 'https://www.twinenglishcentres.com/courses/teacher-development',
    emails: ['sales@twingroup.org'],
    telefono: '+44 (0) 20 8269 5678',
    perfiles: 'Desarrollo profesional docente de inglés: CLIL, metodología y práctica de aula. Niveles intermedios y avanzados',
    nota: 'Cursos de desarrollo docente en Dublín según el folleto 2027: 18 cursos TED de 1 o 2 semanas, 525-950 € (matrícula), con calendario de lunes publicado. Contacto: sales@twingroup.org · +44 (0) 20 8269 5678. Precios del folleto v13/08/26, sujetos a cambio; no incluyen vuelo ni alojamiento.',
    estado: 'por confirmar'
  },
  {
    id: 'mcast',
    nombre: 'MCAST · Institute of Engineering and Transport',
    tipo: 'instituto',
    pais: 'Malta',
    ciudad: 'Paola',
    oid: 'E10043489',
    web: 'https://www.mcast.edu.mt/',
    emails: ['carolina.sofia@mcast.edu.mt', 'jessica.p.silva@mcast.edu.mt'],
    telefono: '+356 2398 7308',
    perfiles: 'Fabricación mecánica, soldadura, mecanizado, electromecánica, automatización, energía y agua',
    nota: 'Instituto público de FP: es la entidad que reúne todos tus ciclos en un mismo campus. El curso académico termina a principios de julio, así que julio y agosto no son viables.',
    estado: 'contacto directo'
  },
  {
    id: 'lcetb',
    nombre: 'Limerick and Clare ETB · College of FET',
    tipo: 'instituto',
    pais: 'Irlanda',
    ciudad: 'Limerick',
    oid: '',
    web: 'https://www.lcetb.ie/',
    emails: ['colm.galvin@lcetb.ie'],
    telefono: '',
    perfiles: 'Metal Fabrication · Mechanical Automation and Maintenance Fitting · Refrigeration',
    nota: 'El encaje técnico más fino de Irlanda para tus módulos. El curso termina a finales de junio; pide confirmación de fechas activas.',
    estado: 'contacto directo'
  },
  {
    id: 'tudublin',
    nombre: 'TU Dublin · School of Mechanical Engineering',
    tipo: 'universidad',
    pais: 'Irlanda',
    ciudad: 'Dublín',
    oid: '',
    web: 'https://www.tudublin.ie/',
    emails: ['aidan.kenny@tudublin.ie', 'erasmus@tudublin.ie'],
    telefono: '',
    perfiles: 'Ingeniería mecánica, talleres, diseño y fabricación, CAD',
    nota: 'Universidad con oficina Erasmus propia. Pide por escrito qué observarías: una visita guiada no es job shadowing.',
    estado: 'contacto directo'
  },
  {
    id: 'corketb',
    nombre: 'Cork ETB · Cork College of FET',
    tipo: 'instituto',
    pais: 'Irlanda',
    ciudad: 'Cork',
    oid: '',
    web: 'https://www.corketb.ie/',
    emails: ['Gerald.Brennan@corketb.ie', 'info@corketb.ie'],
    telefono: '',
    perfiles: 'Mecanizado, fabricación metálica, mantenimiento industrial',
    nota: 'Junta de formación pública con talleres de mecanizado y mantenimiento.',
    estado: 'contacto directo'
  },
  {
    id: 'cdetb',
    nombre: 'City of Dublin ETB · Ballyfermot y Finglas',
    tipo: 'instituto',
    pais: 'Irlanda',
    ciudad: 'Dublín',
    oid: 'E10035309',
    web: 'https://www.cdetb.ie/',
    emails: ['erasmus@intl.cdetb.ie', 'mary.hickie@intl.cdetb.ie'],
    telefono: '+353 1 220 8146',
    perfiles: 'Mecanizado, mantenimiento, instalaciones electromecánicas',
    nota: 'Oficina internacional propia y OID verificado. Centros con talleres en Ballyfermot y Finglas.',
    estado: 'contacto directo'
  },
  {
    id: 'ul',
    nombre: 'University of Limerick · Faculty of Science and Engineering',
    tipo: 'universidad',
    pais: 'Irlanda',
    ciudad: 'Limerick',
    oid: '',
    web: 'https://www.ul.ie/scieng',
    emails: ['scieng@ul.ie'],
    telefono: '+353 61 213394',
    perfiles: 'Ingeniería mecánica y de fabricación, laboratorios',
    nota: 'Buzón de facultad confirmado. Consulta su calendario académico para ver actividad en verano.',
    estado: 'contacto directo'
  },
  {
    id: 'ucc',
    nombre: 'University College Cork · Mechanical Engineering',
    tipo: 'universidad',
    pais: 'Irlanda',
    ciudad: 'Cork',
    oid: '',
    web: 'https://www.ucc.ie/en/mechanical/',
    emails: ['ni.osullivan@ucc.ie'],
    telefono: '',
    perfiles: 'Ingeniería mecánica, inspección dimensional, ensayos',
    nota: 'El correo es de una persona concreta, no un buzón general: confirma antes que gestiona visitas de personal docente.',
    estado: 'verificar destinatario'
  },
  {
    id: 'dcu',
    nombre: 'Dublin City University · School of Mechanical & Manufacturing Engineering',
    tipo: 'universidad',
    pais: 'Irlanda',
    ciudad: 'Dublín',
    oid: '',
    web: 'https://www.dcu.ie/engineeringandcomputing',
    emails: [],
    telefono: '01 700 8710 (Faculty Manager)',
    perfiles: 'Diseño mecánico, fabricación, herramientas digitales de diseño',
    nota: 'No publica correo de la escuela. Llama a la Faculty Manager y pide el contacto de quien coordina visitas de personal docente.',
    estado: 'sin correo publicado'
  },
  {
    id: 'galway',
    nombre: 'University of Galway · School of Engineering',
    tipo: 'universidad',
    pais: 'Irlanda',
    ciudad: 'Galway',
    oid: '',
    web: 'https://www.universityofgalway.ie/engineering/',
    emails: [],
    telefono: '+353 91 524411',
    perfiles: 'Mechanical Engineering, práctica de taller, evaluación',
    nota: 'Solo formulario de contacto. Pega el mensaje indicando el asunto en la primera línea.',
    estado: 'formulario'
  },
  {
    id: 'wea',
    nombre: 'Work Experience Agency Ltd',
    tipo: 'intermediaria',
    ofrece: 'alumnado',
    pais: 'Irlanda',
    ciudad: 'Dublín',
    oid: 'E10170827',
    web: 'https://www.workexperienceagency.com/',
    emails: [],
    telefono: '',
    perfiles: 'Colocación en empresas (por confirmar para docentes)',
    nota: 'Trabaja con empresas, que es la modalidad que mejor puntúa, pero no publica servicio ni precio de job shadowing para profesorado. Pide presupuesto por escrito.',
    estado: 'sin precio publicado'
  },
  {
    id: 'edustay',
    nombre: 'Edu Stay Navigator Ireland Ltd',
    tipo: 'intermediaria',
    ofrece: 'cursos+shadowing',
    pais: 'Irlanda',
    ciudad: 'Dublín',
    oid: '',
    web: 'https://edustaynavigator.ie/',
    emails: ['contact@edustaynavigator.com'],
    telefono: '+353 89 4571990',
    perfiles: 'Job shadowing en centros educativos (sobre todo primaria y secundaria)',
    nota: 'Admite docentes individuales y no organiza vuelos. Su oferta no menciona FP técnica ni empresas: pregunta expresamente.',
    estado: 'sin precio publicado'
  },
  {
    id: 'vivirse',
    nombre: 'Vivirse',
    tipo: 'intermediaria',
    ofrece: 'cursos+shadowing',
    pais: 'Malta',
    ciudad: '',
    oid: 'E10349056',
    web: 'https://vivirse.com/',
    emails: ['erasmus@vivirse.com'],
    telefono: '',
    perfiles: 'Programa a medida (Inteligencia artificial en el aula, job shadowing)',
    nota: 'Es la única con precio cerrado: 350 € por docente, sin viaje, alojamiento ni comidas. Pide confirmación por escrito antes de citarlo.',
    estado: 'precio por confirmar'
  },
  {
    id: 'iberico',
    nombre: 'Proyecto Ibérico',
    tipo: 'intermediaria',
    ofrece: 'cursos+alumnado',
    pais: 'Polonia',
    ciudad: '',
    oid: '',
    web: 'https://proyectoiberico.pl/',
    emails: [],
    telefono: '',
    perfiles: 'Prácticas, cursos y traducciones. Trabaja sobre todo con alumnado, pero ofrece de todo.',
    nota: 'Prácticas, cursos y traducciones. Trabaja sobre todo con alumnado, pero ofrece de todo.',
    estado: 'por presupuesto'
  },
  {
    id: 'tempolibero',
    nombre: 'Tempo Libero',
    tipo: 'intermediaria',
    ofrece: 'cursos+shadowing',
    pais: 'Italia',
    ciudad: 'Brescia, Cremona, Rovigo, Bérgamo',
    oid: '',
    web: 'https://www.cooptempolibero.it/',
    emails: ['carolina.borodina@cooptempolibero.it'],
    telefono: '',
    perfiles: 'Cooperativa con experiencia desde 1987. Todas las familias profesionales. Contacto: Carolina Borodina, +39 335 539 2737.',
    nota: 'Cooperativa con experiencia desde 1987. Todas las familias profesionales. Contacto: Carolina Borodina, +39 335 539 2737.',
    estado: 'por presupuesto'
  },
  {
    id: 'quamasy',
    nombre: 'Quamasy',
    tipo: 'intermediaria',
    ofrece: 'alumnado',
    pais: 'Austria',
    ciudad: 'Yspertal',
    oid: '',
    web: 'https://quamasy.com/',
    emails: ['iraide.felipe@quamasy.com'],
    telefono: '',
    perfiles: 'Prácticas de alumnado en Austria. OID E10434559. 300 € por alumno y empresa, solo al firmar el learning agreement.',
    nota: 'Prácticas de alumnado en Austria. OID E10434559. 300 € por alumno y empresa, solo al firmar el learning agreement.',
    estado: 'prácticas de alumnado'
  },
  {
    id: 'idec',
    nombre: 'IDEC Training Centre',
    tipo: 'intermediaria',
    ofrece: 'cursos',
    pais: 'Grecia',
    ciudad: 'El Pireo',
    oid: '',
    web: 'https://www.idec.gr/',
    emails: [],
    telefono: '',
    perfiles: 'Hasta 30 cursos a medida: gestión escolar, calidad ISO, HACCP, emprendimiento. No es formación técnica de fabricación.',
    nota: 'Hasta 30 cursos a medida: gestión escolar, calidad ISO, HACCP, emprendimiento. No es formación técnica de fabricación.',
    estado: 'cursos a medida'
  },
  {
    id: 'erasmusnostrum',
    nombre: 'Erasmus Nostrum',
    tipo: 'intermediaria',
    ofrece: 'shadowing',
    pais: 'Grecia',
    ciudad: '',
    oid: '',
    web: 'https://www.erasmusnostrum.com/',
    emails: [],
    telefono: '',
    perfiles: 'Movilidades de personal en Grecia.',
    nota: 'Movilidades de personal en Grecia.',
    estado: 'por presupuesto'
  },
  {
    id: 'vitalis',
    nombre: 'Vitalis GmbH · Gut Wehlitz',
    tipo: 'intermediaria',
    ofrece: 'alumnado',
    pais: 'Alemania',
    ciudad: 'Schkeuditz (Leipzig)',
    oid: '',
    web: 'https://www.gut-wehlitz.de/',
    emails: ['j.neumann@gutwehlitz.com'],
    telefono: '',
    perfiles: 'Prácticas de alumnado de 2 a 4 semanas, con talleres propios de mecánica, mecatrónica y robótica. El personal acompañante solo participa en excursiones.',
    nota: 'Prácticas de alumnado de 2 a 4 semanas, con talleres propios de mecánica, mecatrónica y robótica. El personal acompañante solo participa en excursiones.',
    estado: 'prácticas de alumnado'
  },
  {
    id: 'mundus',
    nombre: 'Mundus Group',
    tipo: 'intermediaria',
    ofrece: 'cursos+shadowing',
    pais: 'Varias sedes',
    ciudad: '',
    oid: '',
    web: 'https://mundusgroup.com/',
    emails: [],
    telefono: '',
    perfiles: 'Línea directa con el centro. Buscan job shadowing, formación para profesorado y empresas para alumnado.',
    nota: 'Línea directa con el centro. Buscan job shadowing, formación para profesorado y empresas para alumnado.',
    estado: 'contacto directo'
  },
  {
    id: 'emporio',
    nombre: 'Emporio Idiomas',
    tipo: 'intermediaria',
    ofrece: 'cursos',
    pais: 'España (agencia)',
    ciudad: '',
    oid: '',
    web: 'https://www.emporio-idiomas.com/',
    emails: ['info@emporio-idiomas.com'],
    telefono: '',
    perfiles: 'Agente de escuelas acreditadas: idiomas, CLIL, teacher training y job shadowing. Gratuito para el centro; la comisión la paga la escuela. Contacto: Filomena Sechi, +34 619 181 223.',
    nota: 'Agente de escuelas acreditadas: idiomas, CLIL, teacher training y job shadowing. Gratuito para el centro; la comisión la paga la escuela. Contacto: Filomena Sechi, +34 619 181 223.',
    estado: 'sin coste para el centro'
  }
];

// ---------------------------------------------------------------------------
// 3. CATÁLOGOS CON API (búsqueda en vivo)
// ---------------------------------------------------------------------------
// 6. PORTALES OFICIALES Y RECURSOS (enlaces, sin consulta automatica)
var PORTALES = [
{
n: "Buscador de organizaciones Erasmus+",
g: "organizaciones",
u: "https://webgate.ec.europa.eu/erasmus-esc/index/organisations/search-for-an-organisation",
d: "Registro oficial de la Comisión: filtra por país, sector y acreditación. Requiere sesión, no se puede consultar desde la app.",
oid: true
},
{
n: "EPALE · Partner search",
g: "organizaciones",
u: "https://epale.ec.europa.eu/es/partner-search",
d: "Anuncios de centros y entidades que buscan socios o acogida en educación de adultos y FP.",
oid: false
},
{
n: "PartnerMatch",
g: "organizaciones",
u: "https://partnermatch.eu",
d: "Pone en contacto centros que buscan y ofrecen acogida. Útil para job shadowing.",
oid: false
},
{
n: "ESEP · Partner search",
g: "organizaciones",
u: "https://school-education.ec.europa.eu/en/connect/partner-search",
d: "Buscador de socios de la plataforma europea de educación escolar.",
oid: false
},
{
n: "Plataforma de resultados Erasmus+",
g: "proyectos",
u: "https://erasmus-plus.ec.europa.eu/projects/search?page=1&domain=eplus2021&view=list&map=false&searchType=projects",
d: "Busca proyectos por tema y país para ver con quién han trabajado otros centros. No permite consulta automática.",
oid: false
},
{
n: "TeacherCourses.eu",
g: "cursos",
u: "https://teachercourses.eu/courses/",
d: "Catálogo independiente de proveedores verificados. Integrado en la búsqueda en vivo.",
oid: false
},
{
n: "Erasmus Training Courses · catálogo",
g: "cursos",
u: "https://erasmustrainingcourses.com/course-catalogue",
d: "Catálogo completo de ELA, acreditada por el ministerio italiano. Integrado en la búsqueda.",
oid: false
},
{
n: "EUNEOS",
g: "cursos",
u: "https://www.euneoscourses.eu/",
d: "Cursos en Finlandia y Estonia, con visitas a centros. Integrado en la búsqueda.",
oid: false
},
{
n: "Teachersrise",
g: "cursos",
u: "https://www.teachersrise.eu/courses-list/",
d: "Cursos en Padua con pack de curso, actividad y alojamiento desde 990 €. Integrado en la búsqueda.",
oid: false
},
{
n: "Learning Together",
g: "cursos",
u: "https://www.learning-together.eu/courses-training/",
d: "Cursos en Oporto. Integrado en la búsqueda en vivo.",
oid: false
},
{
n: "ShipCon",
g: "cursos",
u: "https://shipcon.eu.com/upcoming-courses/",
d: "Cursos en Chipre y otros destinos. Su web bloquea la consulta automática; abre el enlace.",
oid: false
},
{
n: "Plus Project",
g: "cursos",
u: "https://plus-project.eu/courses/",
d: "Catálogo pequeño; su API devuelve todo el sitio, así que solo se consulta por enlace.",
oid: false
},
{
n: "CLIC International House",
g: "cursos",
u: "https://clic.es/erasmus/",
d: "Cursos para profesorado en Sevilla, Cádiz y Málaga. Integrado en la búsqueda.",
oid: false
},
{
n: "CareerBridge Europe",
g: "cursos",
u: "https://careerbridgeeurope.com/erasmus-courses-in-europe-for-educationists/",
d: "Recopilatorio de cursos por país. Solo enlace.",
oid: false
},
{
n: "Educat Academy",
g: "cursos",
u: "https://www.educat.academy/erasmus/job-shadowing-guide",
d: "Guía de job shadowing y cursos. Solo enlace.",
oid: false
},
{
n: "Teacher Academy · Job shadowing",
g: "shadowing",
u: "https://www.teacheracademy.eu/job-shadowing/",
d: "Programa de observación de Europass en Dublín y otras sedes. Su web bloquea la consulta automática.",
oid: true
},
{
n: "ErasmusIntern",
g: "alumnado",
u: "https://erasmusintern.org/traineeships",
d: "Bolsa de prácticas para alumnado, no para profesorado. Útil para movilidades de estudiantes.",
oid: false
},
{
n: "Guía del programa y documentos",
g: "normativa",
u: "https://erasmus-plus.ec.europa.eu/resources-and-tools/documents-and-guidelines",
d: "Guía oficial, reglas de financiación y modelos de convenio.",
oid: false
},
{
n: "Convocatoria 2026 · EACEA",
g: "normativa",
u: "https://www.eacea.ec.europa.eu/news-events/news/launch-2026-erasmus-call-proposals-and-programme-guide-2025-11-14_en",
d: "Anuncio de la convocatoria y de la guía del programa.",
oid: false
},
{
n: "SEPIE · Portal nacional",
g: "normativa",
u: "https://www.erasmusplus.gob.es",
d: "Agencia nacional española: convocatorias, baremos y justificación.",
oid: false
},
{
n: "British Council · Erasmus+",
g: "normativa",
u: "https://www.britishcouncil.org/school-resources/erasmusplus",
d: "Recursos para centros que buscan socio en Reino Unido.",
oid: false
},
{
n: "GOV.UK · The Erasmus Programme",
g: "normativa",
u: "https://www.gov.uk/government/publications/the-erasmus-programme/overview-of-the-erasmus-programme",
d: "",
oid: false
},
{
n: "Academias de Profesores Erasmus+",
g: "academias",
u: "https://education.ec.europa.eu/es/education-levels/school-education/erasmus-teacher-academies",
d: "Red europea de academias de formación docente. Informativo.",
oid: false
},
{
n: "Pact for Skills · Teacher Academies",
g: "academias",
u: "https://pact-for-skills.ec.europa.eu/stakeholders-and-business/funding-opportunities/erasmus-teacher-academies_en",
d: "Financiación de las academias de profesores. Informativo.",
oid: false
},
{
n: "Nuevas Academias de Profesores (2026)",
g: "academias",
u: "https://education.ec.europa.eu/news/16-new-erasmus-teacher-academies-to-promote-excellence-in-teacher-education-in-europe",
d: "Noticia con las 16 academias nuevas. Informativo.",
oid: false
}
,
{
n: "Erasmus+ Reino Unido · National Agency",
g: "organizaciones",
u: "https://www.erasmusplus.org.uk/",
d: "Agencia nacional británica: el Reino Unido vuelve a Erasmus+ el 1 de enero de 2027. Su web bloquea la consulta automática.",
oid: false
},
{
n: "Movetia · Erasmus+ Suiza",
g: "organizaciones",
u: "https://movetia.ch/en/erasmus/for-international-partners",
d: "Agencia nacional suiza: Suiza participa como país asociado desde el 1 de enero de 2027.",
oid: false
},
{
n: "Association of Colleges · Reino Unido",
g: "organizaciones",
u: "https://www.aoc.co.uk/",
d: "Asociación nacional de los colleges de Formación Profesional (Further Education) del Reino Unido.",
oid: false
},
{
n: "Convocatoria 2027 · EAC/A11/2026",
g: "normativa",
u: "https://eur-lex.europa.eu/legal-content/ES/ALL/?uri=OJ:C_202606148",
d: "Convocatoria oficial 2027 (18-11-2026, 5.360 M €). KA1 de FP, escuelas, adultos y educación superior: 18 de febrero de 2027; asociaciones: 9 de marzo de 2027.",
oid: false
},
{
n: "SEPIE · Suiza y Reino Unido en 2027",
g: "normativa",
u: "http://sepie.es/doc/comunicacion/prensa/2026/nota_aclaraciones_uk_suiza.pdf",
d: "Aclaraciones del SEPIE (17-09-2026): mismas reglas que un Estado miembro, visados, carta ECHE obligatoria para universidades y regla de «newcomer».",
oid: false
}
];

var FUENTES = [
  { id:'twin', nombre:'Twin English Centre Dublin (Twin Group)', pais:'Irlanda', tipo:'organizadora', base:'https://www.twinenglishcentres.com/', eps:[], web:'https://www.twinenglishcentres.com/courses/teacher-development', html:'' },
  { id:'erasmuslearn', nombre:'ErasmusLearn', pais:'Grecia', tipo:'organizadora', base:'https://erasmuslearn.eu/', eps:['posts'], web:'https://erasmuslearn.eu/', html:'https://erasmuslearn.eu/?s=' },
  { id:'buinho', nombre:'Buinho Education', pais:'Portugal', tipo:'organizadora', base:'https://buinho.education/', eps:['posts','pages'], web:'https://buinho.education/', html:'https://buinho.education/?s=' },
  { id:'learning', nombre:'Learning Together', pais:'Portugal', tipo:'organizadora', base:'https://www.learning-together.eu/', eps:[], web:'https://www.learning-together.eu/', html:'https://www.learning-together.eu/?s=' },
  { id:'euneos', nombre:'Euneos', pais:'Finlandia / Estonia', tipo:'organizadora', base:'https://www.euneoscourses.eu/', eps:['product','event'], web:'https://www.euneoscourses.eu/', html:'https://www.euneoscourses.eu/?s=' },
  { id:'cultivating', nombre:'Cultivating Futures', pais:'Portugal', tipo:'organizadora', base:'https://cultivatingfutures.eu/', eps:['posts','pages'], web:'https://cultivatingfutures.eu/', html:'https://cultivatingfutures.eu/?s=' },
  { id:'projectland', nombre:'Project Land', pais:'Chipre', tipo:'organizadora', base:'https://projectland.eu/', eps:['posts'], web:'https://projectland.eu/', html:'https://projectland.eu/?s=' },
  { id:'croatia', nombre:'Erasmus Courses Croatia', pais:'Croacia', tipo:'organizadora', base:'https://erasmuscoursescroatia.com/', eps:['posts','pages'], web:'https://erasmuscoursescroatia.com/', html:'https://erasmuscoursescroatia.com/?s=' },
  { id:'tti', nombre:'Teacher Training Ireland', pais:'Irlanda', tipo:'organizadora', base:'https://teachertraining.ie/', eps:['pages'], web:'https://teachertraining.ie/', html:'https://teachertraining.ie/?s=' },
  { id:'europass', nombre:'Europass Teacher Academy', pais:'Varias sedes', tipo:'organizadora', base:'https://www.teacheracademy.eu/', eps:[], web:'https://www.teacheracademy.eu/', html:'https://www.teacheracademy.eu/?s=' },
  { id:'pms', nombre:'PMS Erasmus Plus', pais:'Islandia', tipo:'organizadora', base:'https://www.pmserasmusplus.com/', eps:['posts','pages'], web:'https://www.pmserasmusplus.com/', html:'https://www.pmserasmusplus.com/?s=' },
  { id:'ntredu', nombre:'New Teaching Resources (NTR)', pais:'Islandia', tipo:'organizadora', base:'https://ntredu.com/', eps:['posts','pages'], web:'https://ntredu.com/', html:'https://ntredu.com/?s=' },
  { id:'etimalta', nombre:'ETI Malta', pais:'Malta', tipo:'organizadora', base:'https://etimalta.com/', eps:['posts','pages'], web:'https://etimalta.com/', html:'https://etimalta.com/?s=' },
  { id:'englishmatters', nombre:'English Matters', pais:'Irlanda', tipo:'organizadora', base:'https://www.englishmatters.org/', eps:['curso'], web:'https://www.englishmatters.org/', html:'https://www.englishmatters.org/?s=' },
  { id:'itc', nombre:'ITC International', pais:'Chequia', tipo:'organizadora', base:'https://www.itc-international.eu/', eps:['posts','pages'], web:'https://www.itc-international.eu/', html:'https://www.itc-international.eu/?s=' },
  { id:'ela', nombre:'ELA · Erasmus Training Courses', pais:'Italia', tipo:'organizadora', base:'https://www.erasmustrainingcourses.com/', eps:['posts','pages'], web:'https://www.erasmustrainingcourses.com/', html:'https://www.erasmustrainingcourses.com/?s=' },
  { id:'learninstitute', nombre:'LEARN Institute', pais:'Francia', tipo:'organizadora', base:'https://www.learninstitute.net/', eps:['posts','pages'], web:'https://www.learninstitute.net/', html:'https://www.learninstitute.net/?s=' },
  { id:'teachersrise', nombre:'Teachersrise', pais:'Italia', tipo:'organizadora', base:'https://teachersrise.eu/', eps:['pages'], web:'https://teachersrise.eu/', html:'https://teachersrise.eu/?s=' },
  { id:'futurelearning', nombre:'Future Learning', pais:'Irlanda', tipo:'organizadora', base:'https://futurelearning.ie/', eps:['pages'], web:'https://futurelearning.ie/', html:'https://futurelearning.ie/?s=' },
  { id:'azureducation', nombre:'Azur Education', pais:'Irlanda', tipo:'organizadora', base:'https://azureducation.com/', eps:['posts','pages'], web:'https://azureducation.com/', html:'https://azureducation.com/?s=' },
  { id:'frenchnormandy', nombre:'French in Normandy · IH', pais:'Francia', tipo:'organizadora', base:'https://www.frenchinnormandy.com/', eps:['posts','pages'], web:'https://www.frenchinnormandy.com/', html:'https://www.frenchinnormandy.com/?s=' },
  { id:'educademy', nombre:'Educademy Prague', pais:'Chequia', tipo:'organizadora', base:'http://educademyprague.com/', eps:[], web:'http://educademyprague.com/', html:'' },
  { id:'edufuture', nombre:'Edufuture', pais:'Finlandia', tipo:'organizadora', base:'https://www.edufuture.eu/', eps:[], web:'https://www.edufuture.eu/', html:'' },
  { id:'eduborealis', nombre:'Eduborealis', pais:'Finlandia', tipo:'organizadora', base:'https://eduborealis.com/', eps:[], web:'https://eduborealis.com/', html:'' },
  { id:'interact', nombre:'Interact', pais:'Grecia / Polonia', tipo:'organizadora', base:'https://www.interact.gr/', eps:[], web:'https://www.interact.gr/', html:'' },
  { id:'smartteachers', nombre:'Smart Teachers Play More', pais:'Islandia', tipo:'organizadora', base:'https://smartteachersplaymore.com/', eps:[], web:'https://smartteachersplaymore.com/', html:'' },
  { id:'sheimar', nombre:'Sistema Educativo Finlandés', pais:'Finlandia', tipo:'organizadora', base:'https://www.sistemaeducativofinlandes.com/', eps:[], web:'https://www.sistemaeducativofinlandes.com/', html:'' },
  { id:'atlas', nombre:'Atlas Language School', pais:'Irlanda / Malta', tipo:'organizadora', base:'https://atlaslanguageschool.com/', eps:[], web:'https://atlaslanguageschool.com/', html:'' },
  { id:'ces', nombre:'CES Schools', pais:'Irlanda / Reino Unido', tipo:'organizadora', base:'https://www.ces-schools.com/', eps:[], web:'https://www.ces-schools.com/', html:'' },
  { id:'nile', nombre:'NILE', pais:'Reino Unido / Malta', tipo:'organizadora', base:'https://www.nile-elt.com/', eps:[], web:'https://www.nile-elt.com/', html:'' },
  { id:'alphamalta', nombre:'Alpha School of English', pais:'Malta', tipo:'organizadora', base:'https://alphaschoolmalta.com/', eps:[], web:'https://alphaschoolmalta.com/', html:'' },
  { id:'cavilam', nombre:'Cavilam', pais:'Francia', tipo:'organizadora', base:'https://www.cavilam.com/', eps:[], web:'https://www.cavilam.com/', html:'' },
  { id:'lyonbleu', nombre:'Lyon Bleu International', pais:'Francia', tipo:'organizadora', base:'https://www.lyon-bleu.fr/', eps:[], web:'https://www.lyon-bleu.fr/', html:'' },
  { id:'studytravel', nombre:'Study Travel', pais:'España (gestión)', tipo:'organizadora', base:'https://www.studytravel.es/', eps:[], web:'https://www.studytravel.es/', html:'' },
  { id:'ici', nombre:'Intercultural Iceland (ICI)', pais:'Islandia', tipo:'organizadora', base:'https://www.ici.is/', eps:[], web:'https://www.ici.is/', html:'' },
  { id:'platform21', nombre:'Platform 21', pais:'Croacia', tipo:'organizadora', base:'https://erasmus.courses/', eps:[], web:'https://erasmus.courses/', html:'' },
  { id:'erasmusireland', nombre:'Erasmus Courses Ireland', pais:'Irlanda', tipo:'organizadora', base:'https://erasmuscoursesireland.eu/', eps:[], web:'https://erasmuscoursesireland.eu/', html:'' },
  { id:'eun', nombre:'European Schoolnet', pais:'Bélgica', tipo:'organizadora', base:'http://www.eun.org/', eps:[], web:'http://www.eun.org/', html:'' },
  { id:'itl', nombre:'ITL Institute', pais:'Turquía', tipo:'organizadora', base:'http://itl-institute.com/', eps:[], web:'http://itl-institute.com/', html:'' },
  { id:'mle', nombre:'Motivated Learning for Everyone', pais:'Suecia', tipo:'organizadora', base:'', eps:[], web:'', html:'' },
  { id:'aprende', nombre:'Academia Aprende Erasmus', pais:'España', tipo:'organizadora', base:'https://www.aprendeoposiciones.com/', eps:[], web:'https://www.aprendeoposiciones.com/', html:'' },
  { id:'teachercourses', nombre:'TeacherCourses.eu', pais:'Varias sedes', tipo:'organizadora', base:'https://teachercourses.eu', eps:[], web:'https://teachercourses.eu/courses/', html:'', cat:'https://teachercourses.eu/courses/' },
  { id:'clic', nombre:'CLIC International House', pais:'España', tipo:'organizadora', base:'https://clic.es', eps:['pages'], web:'https://clic.es/erasmus/', html:'https://clic.es/?s=' },
  { id:'edustay', nombre:'Edu Stay Navigator', pais:'Irlanda', tipo:'intermediaria', ofrece:'cursos+shadowing', base:'https://edustaynavigator.ie/', eps:[], web:'https://edustaynavigator.ie/', html:'' },
  { id:'vivirse', nombre:'Vivirse', pais:'Malta', tipo:'intermediaria', ofrece:'cursos+shadowing', base:'https://vivirse.com/', eps:[], web:'https://vivirse.com/', html:'' },
  { id:'iberico', nombre:'Proyecto Ibérico', pais:'Polonia', tipo:'intermediaria', ofrece:'cursos+alumnado', base:'https://proyectoiberico.pl/', eps:[], web:'https://proyectoiberico.pl/', html:'' },
  { id:'tempolibero', nombre:'Tempo Libero', pais:'Italia', tipo:'intermediaria', ofrece:'cursos+shadowing', base:'https://www.cooptempolibero.it/', eps:[], web:'https://www.cooptempolibero.it/', html:'' },
  { id:'idec', nombre:'IDEC Training Centre', pais:'Grecia', tipo:'intermediaria', ofrece:'cursos', base:'https://idec.gr/', eps:[], web:'https://idec.gr/', html:'' },
  { id:'mundus', nombre:'Mundus Group', pais:'Varias sedes', tipo:'intermediaria', ofrece:'cursos+shadowing', base:'https://mundusgroup.com/', eps:[], web:'https://mundusgroup.com/', html:'' },
  { id:'emporio', nombre:'Emporio Idiomas', pais:'España (agencia)', tipo:'intermediaria', ofrece:'cursos', base:'https://www.emporio-idiomas.com/', eps:[], web:'https://www.emporio-idiomas.com/', html:'' },
];

// 1b. CURSOS DE LA HOJA DEL CENTRO (145 filas, normalizadas)
var HOJA = [
  {p:"Irlanda",c:"Dublín",t:"Intensive English (TED 1.1)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"1 semana · 28 lecciones / 21 h",pr:"445 €"},
  {p:"Irlanda",c:"Dublín",t:"Intensive English (TED 1.2)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"2 semanas · 56 lecciones / 42 h",pr:"810 €"},
  {p:"Irlanda",c:"Dublín",t:"Modern Methodologies for the Language Classroom (TED 2.1)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"1 semana · 25 lecciones / 18,75 h",pr:"525 €"},
  {p:"Irlanda",c:"Dublín",t:"Modern Methodologies for the Language Classroom (TED 2.2)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"2 semanas · 50 lecciones / 37,5 h",pr:"950 €"},
  {p:"Irlanda",c:"Dublín",t:"Theory/Practice of CLIL (TED 4.1)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"1 semana · 25 lecciones / 18,75 h",pr:"525 €"},
  {p:"Irlanda",c:"Dublín",t:"Theory/Practice of CLIL (TED 4.2)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"2 semanas · 50 lecciones / 37,5 h",pr:"950 €"},
  {p:"Irlanda",c:"Dublín",t:"Using Technology and AI in the Classroom (TED 6.1)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"1 semana · 25 lecciones / 18,75 h",pr:"525 €"},
  {p:"Irlanda",c:"Dublín",t:"Using Technology and AI in the Classroom (TED 6.2)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"2 semanas · 50 lecciones / 37,5 h",pr:"950 €"},
  {p:"Irlanda",c:"Dublín",t:"Project Based Learning (TED 8.1)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"1 semana · 25 lecciones / 18,75 h",pr:"525 €"},
  {p:"Irlanda",c:"Dublín",t:"Maximising the Potential of Work Experience (TED 10.1)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"1 semana · 25 lecciones / 18,75 h",pr:"525 €"},
  {p:"Irlanda",c:"Dublín",t:"Intensive English + Modern Methodologies (TED 3.2)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"2 semanas · 53 lecciones / 39,75 h",pr:"920 €"},
  {p:"Irlanda",c:"Dublín",t:"Intensive English + CLIL (TED 5.2)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"2 semanas · 53 lecciones / 39,75 h",pr:"920 €"},
  {p:"Irlanda",c:"Dublín",t:"Intensive English + Technology and AI (TED 7.2)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"2 semanas · 53 lecciones / 39,75 h",pr:"920 €"},
  {p:"Irlanda",c:"Dublín",t:"Intensive English + Project Based Learning (TED 9.2)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"2 semanas · 53 lecciones / 39,75 h",pr:"920 €"},
  {p:"Irlanda",c:"Dublín",t:"Intensive English + Work Experience (TED 11.2)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"2 semanas · 53 lecciones / 39,75 h",pr:"920 €"},
  {p:"Irlanda",c:"Dublín",t:"Emotional Wellbeing and Mindful Teaching (TED 12.1)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"1 semana · 25 lecciones / 18,75 h",pr:"525 €"},
  {p:"Irlanda",c:"Dublín",t:"Understanding Neurodiversity in Educational Setting (TED 13.1)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"1 semana · 25 lecciones / 18,75 h",pr:"525 €"},
  {p:"Irlanda",c:"Dublín",t:"Green Education · Teaching for a Sustainable Future (TED 14.1)",o:"Twin English Centre Dublin",u:"https://www.twinenglishcentres.com/courses/teacher-development",d:"1 semana · 25 lecciones / 18,75 h",pr:"525 €"},
  {p:"Irlanda",c:"Dublín",t:"English Language Teacher Development Courses (CLIL y metodología; fechas fijas o a demanda para grupos cerrados)",o:"Twin English Centre Dublin (Twin Group)",u:"https://www.twinenglishcentres.com/courses/teacher-development"},
  {p:"Alemania",c:"Berlín",t:"Conflict management, emotional intelligence, bullying prevention.",o:"Europass Teacher Academy",u:""},
  {p:"Alemania",c:"Berlin",t:"Heritage”",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/courses-location/florence/"},
  {p:"Alemania",c:"Berlin",t:"Project-Based Learning (PBL): Make Students’ Learning Real and Effective",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/project-based-learning/"},
  {p:"Alemania",c:"Berlín",t:"Teacher Academy en Dublin titulado The 4 C\'s: creativity, crítical thinking, communication and collaboration in schools",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/intermediate-english/"},
  {p:"Bélgica",c:"Belgica",t:"Artificial Intelligent for Education",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/photo-video-making/"},
  {p:"Bélgica",c:"Bruselas",t:"Future Classroom Lab de European schoolnet",o:"European Schoolnet",u:""},
  {p:"Chequia",c:"Praga",t:"Coaching in the classroom",o:"Educademy Prague",u:"http://educademyprague.com/"},
  {p:"Chequia",c:"Praga",t:"Education Equity - Inclusive education",o:"Educademy Prague",u:"http://educademyprague.com/"},
  {p:"Chequia",c:"Praga",t:"STEM : A Step For the 21st Century Education",o:"Educademy Prague",u:"http://educademyprague.com/"},
  {p:"Chequia",c:"Praga",t:"The Importance Of Coaching For 21st Century Teachers",o:"Educademy Prague",u:"http://educademyprague.com/"},
  {p:"Chequia",c:"Praga",t:"Creative thinking",o:"ITC International",u:"https://www.itc-international.eu/"},
  {p:"Chequia",c:"Praga",t:"Metodologías",o:"ITC International",u:"https://www.itc-international.eu/"},
  {p:"Chequia",c:"Czech Republic",t:"Metodologías innovadoras",o:"ITC International",u:"https://www.itc-international.eu/erasmusplus/ict-in-education"},
  {p:"Chequia",c:"Czech Republic",t:"New aproveches to teaching",o:"ITC International",u:"https://www.itc-international.eu/erasmusplus/ict-in-education"},
  {p:"Chequia",c:"Czech Republic",t:"Teaching-in-the-ai-age",o:"ITC International",u:"https://itc-international.eu/erasmusplus/teaching-in-the-ai-age"},
  {p:"Chipre",c:"",t:"English Language Course ( advanced level) de Europass Teacher Academy.",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/"},
  {p:"Chipre",c:"Chipre",t:"Europass en Chipre, English for Educators",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/intercultural-classroom-management/"},
  {p:"Chipre",c:"",t:"21st century skills",o:"Project Land",u:"https://projectland.eu/"},
  {p:"Croacia",c:"Croacia",t:"Gamificación",o:"Erasmus Courses Croatia",u:"https://erasmuscoursescroatia.com/"},
  {p:"Croacia",c:"Croacia",t:"Escuelas Inclusivas",o:"Platform 21",u:"https://erasmus.courses/"},
  {p:"Finlandia",c:"Helsinki",t:"The Highlights of Finnish Education",o:"Eduborealis",u:""},
  {p:"Finlandia",c:"Helsinki",t:"Structured Educational Visit to Schools & Training Seminars",o:"English Matters",u:"https://www.englishmatters.org/"},
  {p:"Finlandia",c:"Finlandia",t:"Environmental-education-finland",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/environmental-education-finland/"},
  {p:"Finlandia",c:"Finlandia",t:"Learning outside the classroom in Finland",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/outside-education-in-finland/"},
  {p:"Finlandia",c:"Helsinki",t:"Innovative Approaches to Teaching",o:"ITC International",u:"https://www.itc-international.eu/"},
  {p:"Finlandia",c:"Helsinki",t:"Todas las etapas educativas",o:"Sistema Educativo Finlandés",u:"https://www.sistemaeducativofinlandes.com/"},
  {p:"Finlandia y Estonia",c:"Finlandia y Estonia",t:"Visita a centros",o:"Edufuture",u:"https://www.edufuture.eu/"},
  {p:"Finlandia y Estonia",c:"Finlandia y Estonia",t:"Benchmarking course",o:"Euneos",u:"https://www.euneoscourses.eu/"},
  {p:"Francia",c:"Vichy",t:"Formacion referente al idioma francés",o:"Cavilam",u:"https://www.cavilam.com/formations-professeurs-en-presentiel/"},
  {p:"Francia",c:"Chantilly",t:"Cultural Diversity in Class: Inclusion & Integration",o:"LEARN Institute",u:"https://www.learninstitute.net/home"},
  {p:"Francia",c:"Lyon",t:"Formación de francés",o:"Lyon Bleu International",u:"https://www.lyon-bleu.fr/es/"},
  {p:"Francia",c:"Francia",t:"Prefeccionar francés",o:"Lyon Bleu International",u:"https://www.lyon-bleu.fr/es/"},
  {p:"Francia",c:"Lyon",t:"Curso para profesores de francés con unas horas de refuerzo del idioma.",o:"Lyon Bleu International En Lyon, Francia.",u:""},
  {p:"Francia",c:"Vichy",t:"Curso perfeccionamiento de francés",o:"Study Travel",u:"https://www.studytravel.es/cursos-de-frances-en-vichy"},
  {p:"Francia",c:"Vichy",t:"Perfeccionamiento de francés",o:"Study Travel",u:"https://www.studytravel.es/"},
  {p:"Grecia",c:"Heraclion",t:"3d printing and Robotics",o:"ErasmusLearn",u:"https://erasmuslearn.eu/"},
  {p:"Grecia",c:"Grecia",t:"Cliling-with-art-and-in-nature",o:"ErasmusLearn",u:"https://erasmuslearn.eu/cliling-with-art-and-in-nature/"},
  {p:"Grecia",c:"Heraclion",t:"Steam",o:"ErasmusLearn",u:"https://erasmuslearn.eu/"},
  {p:"Grecia",c:"Grecia",t:"Agenda 2030: ICT Tools for Sustainable Development",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/?s=Agenda+"},
  {p:"Grecia",c:"Grecia",t:"Aprendizaje basado en proyectos",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/"},
  {p:"Grecia",c:"Grecia",t:"Deep Democracy de europass teacher academy en Atenas",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/intermediate-english/"},
  {p:"Grecia",c:"Atenas",t:"Instructional strategies to address the diverse needs of all students",o:"Europass Teacher Academy",u:""},
  {p:"Grecia",c:"Atenas",t:"Sobre diseño universal del aprendizaje",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/"},
  {p:"Hungría",c:"Hungria",t:"A Satisfying School Experience: Strategies and Skills for Teachers",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/"},
  {p:"Hungría",c:"Budapest",t:"DIGITAL TOOLS AND TECHNIQUES FOR STUDENTS ENGAGEMENT",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/courses-location/budapest/"},
  {p:"Hungría",c:"Hungria",t:"Gestión emocional en el aula",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/"},
  {p:"Irlanda",c:"Ireland",t:"AICLE",o:"Atlas Language School",u:"https://atlaslanguageschool.com/cursos-eramus-plus-para-profesores/?lang=es"},
  {p:"Irlanda",c:"Ireland",t:"English language training, en Dublín, de Atlas school",o:"Atlas Language School",u:"https://www.teacheracademy.eu/course/intercultural-classroom-management/"},
  {p:"Irlanda",c:"Dublin",t:"Language, Methodology and Culture",o:"Atlas Language School",u:"https://atlaslanguageschool.com/"},
  {p:"Irlanda",c:"Dublin",t:"Inmersión",o:"Azur Education",u:"https://azureducation.com/"},
  {p:"Irlanda",c:"Dublín /Edimburgo",t:"Activate your English for teaching",o:"English Matters",u:""},
  {p:"Irlanda",c:"Dublín/Leeds",t:"Courses for teachers \"CLIL 1 semana",o:"English Matters",u:"https://www.englishmatters.org/"},
  {p:"Irlanda",c:"Dublin",t:"Englsih and culture",o:"English Matters",u:"https://englishmatters.org/#"},
  {p:"Irlanda",c:"Dublin",t:"ICT Maximising Digital Competence in Teaching and Learning",o:"English Matters",u:"https://www.englishmatters.org/oferta-formativa/erasmus_plus/ICT-Maximising-Digital-Competence"},
  {p:"Irlanda",c:"Dublin",t:"Talking to People (C1, C2): A Language and Culture course for Teachers – Dublin, Ireland",o:"English Matters",u:"https://englishmatters.org/#"},
  {p:"Irlanda",c:"DUBLIN",t:"2 week intensive English course and CLIL for teachers",o:"Europass Teacher Academy",u:""},
  {p:"Irlanda",c:"Dublin",t:"Advanced language teaching, task based approach",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/"},
  {p:"Irlanda",c:"Ireland",t:"Artificial Intelligent for Education: Inclusion",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/photo-video-making/"},
  {p:"Irlanda",c:"Dublin",t:"Clil",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/"},
  {p:"Irlanda",c:"Dublin",t:"Clil in secundary education",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/topic/clil/"},
  {p:"Irlanda",c:"Ireland",t:"DRAMA TECHNIQUES",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/"},
  {p:"Irlanda",c:"Dublin",t:"Embracing diversity and preventing violence and bullying",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/"},
  {p:"Irlanda",c:"Dublin",t:"Environmental Education: Learning and Acting for a Better Future",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/environmental-education/"},
  {p:"Irlanda",c:"Dublin",t:"Curso de perfeccionamiento de inglés",o:"Study Travel",u:""},
  {p:"Irlanda y Malta",c:"Dublin /Malta",t:"Language, Methodology and Culture",o:"Atlas Language School",u:"https://atlaslanguageschool.com/erasmus-plus-teacher-training-courses/"},
  {p:"Irlanda y Reino Unido",c:"Dublin/ Reino Unido",t:"The 21st century classroom new ideas for a new era",o:"CES Schools",u:"https://www.ces-schools.com/adult-courses/teachers-training"},
  {p:"Irlanda/Dublín",c:"padova o en dublin",t:"CLIL MATTERS",o:"Teachersrise",u:""},
  {p:"Islandia",c:"Reikiavik",t:"Educación Finlandesa",o:"Edufuture",u:"https://visitedufinn.com/erasmus-courses-in-finland/?gclid=Cj0KCQiAwP6sBhDAARIsAPfK_wZSdVj95qf1OCcf8GGvton07SPCPFT3OfEy9_GL1Y2SdZ7Kuh-XKkAaAs3eEALw_wcB"},
  {p:"Islandia",c:"Reikiavik",t:"Super Week of Sustainability - Practice what you preach",o:"Edufuture",u:"https://visitedufinn.com/erasmus-courses-in-finland/?gclid=Cj0KCQiAwP6sBhDAARIsAPfK_wZSdVj95qf1OCcf8GGvton07SPCPFT3OfEy9_GL1Y2SdZ7Kuh-XKkAaAs3eEALw_wcB"},
  {p:"Islandia",c:"Reykjavik",t:"Structured Educational Visit to Schools & Training Seminars",o:"English Matters",u:"https://www.englishmatters.org/"},
  {p:"Islandia",c:"Reikiavik",t:"Structured Educational Visit to Schools & Training Seminars in Iceland",o:"English Matters",u:"https://englishmatters.org/#"},
  {p:"Islandia",c:"Iceland",t:"Assesment for learning",o:"Intercultural Iceland (ICI)",u:"https://ici.is/en/courses-and-education"},
  {p:"Islandia",c:"Iceland",t:"Assessment for learning",o:"Intercultural Iceland (ICI)",u:"https://www.ici.is/en/courses-and-education"},
  {p:"Islandia",c:"Iceland",t:"Intercultural Iceland",o:"Intercultural Iceland (ICI)",u:"https://www.ici.is/en/courses-and-education"},
  {p:"Islandia",c:"Iceland",t:"Sensitiztion traing on discrimination, racism, diversity",o:"Intercultural Iceland (ICI)",u:"https://ici.is/en/courses-and-education"},
  {p:"Islandia",c:"Iceland",t:"Sesnsitization training on discrimination, racism,diversity,etc.",o:"Intercultural Iceland (ICI)",u:"https://www.ici.is/en/courses-and-education"},
  {p:"Islandia",c:"Reykjavik",t:"KA1 REYKJAVIK (IC) – OUTDOOR EDUCATION ACTIVITIES FOR HEALTH AND ENVIRONMENTAL AWARENESS",o:"New Teaching Resources (NTR)",u:"https://ntredu.com/"},
  {p:"Islandia",c:"Iceland",t:"Ka1-reykjavik-ic-outdoor-ed",o:"New Teaching Resources (NTR)",u:"https://ntredu.com/ka1-reykjavik-ic-outdoor-ed/"},
  {p:"Islandia",c:"Reykjavík",t:"OUTDOOR EDUCATION - SUSTAINABLE EDUCATION,ACTIVITIES FOR HEALTH AND ENVIRONMENTAL AWARENESS",o:"New Teaching Resources (NTR)",u:""},
  {p:"Islandia",c:"Reikjavik",t:"(ICT\'s), WEB APPLICATION, SOCIAL NETWORKS & ONLINE TOOLS FOR A NEW EDUCATION",o:"PMS Erasmus Plus",u:"https://www.pmserasmusplus.com"},
  {p:"Islandia",c:"Iceland",t:"Digitalization",o:"PMS Erasmus Plus",u:"https://www.pmserasmusplus.com/reikjavik"},
  {p:"Islandia",c:"Reykjavík",t:"Inclusion in the digital classroom: active and cooperative learning.",o:"PMS Erasmus Plus",u:""},
  {p:"Islandia",c:"Reikiavik",t:"REYKJAVÍK. NATURE EVERYWHERE",o:"PMS Erasmus Plus",u:"https://www.pmserasmusplus.com/"},
  {p:"Islandia",c:"Islandia",t:"Sostenibilidad",o:"PMS Erasmus Plus",u:""},
  {p:"Islandia",c:"Reikiavik",t:"KINDERGARTEN TEACHERS PLAY TO LEARN MORE",o:"Smart Teachers Play More",u:"https://smartteachersplaymore.com/courses-spain/"},
  {p:"Italia",c:"Bologna",t:"Erasmus training courses",o:"ELA · Erasmus Training Courses",u:"https://www.erasmustrainingcourses.com/home_es.html"},
  {p:"Italia",c:"Italy",t:"Art as Therapy: Self-Expression and Special Needs in Art Education",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/art-as-therapy/"},
  {p:"Italia",c:"Florencia",t:"Atención a la diversidad",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/"},
  {p:"Italia",c:"Florencia",t:"CLIL y PBL",o:"Europass Teacher Academy",u:""},
  {p:"Italia",c:"Florencia",t:"Cultivating DiVersity and Inclusion",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/"},
  {p:"Italia",c:"Florencia",t:"El uso de las Tics en el aula para migrantes",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/courses-location/florence/"},
  {p:"Italia",c:"Florencia",t:"Enseñanza basada en juegos de mesa.",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/"},
  {p:"Italia",c:"Italy",t:"Facing diversity",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/intercultural-classroom-management/"},
  {p:"Italia",c:"Italy",t:"Ingles",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/intermediate-english/"},
  {p:"Italia",c:"Florencia",t:"Inteligencia Emocional",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/photo-video-making/"},
  {p:"Italia",c:"Florencia",t:"Manaing a diverse Classroom",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/"},
  {p:"Malta",c:"San Paul Bay",t:"English development for Teachers.",o:"Alpha School of English",u:"https://alphaschoolmalta.com/"},
  {p:"Malta",c:"Malta",t:"Erasmus+ General English Language Training",o:"Atlas Language School",u:"https://atlaslanguageschool.com/"},
  {p:"Malta",c:"Malta",t:"ALL ABOARD THE PRIMARY CLASSROOM METHODOLOGY FOR PRIMARY SCHOOL",o:"ETI Malta",u:"https://etimalta.com/teacher-training/erasmus/"},
  {p:"Malta",c:"Malta",t:"Metodologías",o:"ETI Malta",u:"https://etimalta.com/teacher-training/erasmus/"},
  {p:"Malta",c:"Malta",t:"Artificial Intelligence for Education",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/courses-location/malta/"},
  {p:"Malta",c:"",t:"Malta sobre Inteligencia Artificial",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/courses-location/malta/"},
  {p:"Malta",c:"Malta/Norwich",t:"Language Teaching Methologies",o:"NILE",u:"https://ese-edu.com/es/english-courses/nile-teacher-training/"},
  {p:"Países Bajos",c:"Amsterdam",t:"Drama Games to Foster Participation in Primary Schools",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/"},
  {p:"Polonia y Grecia",c:"Polonia",t:"Games",o:"Interact",u:"https://www.interact.gr/gamification"},
  {p:"Portugal",c:"Portugal",t:"METODOLOGÍAS ACTIVAS PARA EL PROCESO DE ENSEÑANZA Y APRENDIZAJE CURSO EN ESPAÑOL",o:"Academia Aprende Erasmus",u:"https://www.aprendeoposiciones.com/noticias/ver"},
  {p:"Portugal",c:"Carcavelos",t:"Built your robot",o:"Buinho Education",u:"https://buinho.education/build-your-robot/"},
  {p:"Portugal",c:"Oporto",t:"Future Classroom: Apps for Education",o:"Buinho.Education",u:"https://buinho.education/"},
  {p:"Portugal",c:"Lisboa",t:"Robótica Steam",o:"Buinho.Education",u:"https://buinho.education/"},
  {p:"Portugal",c:"Portugal",t:"Steam",o:"Buinho.Education",u:"https://buinho.education/all-courses/"},
  {p:"Portugal",c:"Lisboa",t:"Curso de sostenibilidad",o:"Cultivating Futures",u:"https://cultivatingfutures.eu/erasmus-environmental-education/"},
  {p:"Portugal",c:"Portugal",t:"Small Actions with Big Impac",o:"Cultivating Futures",u:"https://cultivatingfutures.eu/"},
  {p:"Portugal",c:"Portugal",t:"Sobre emergencia climática y demás cuestiones eco",o:"Cultivating Futures",u:"https://cultivatingfutures.eu/"},
  {p:"Portugal",c:"Portugal",t:"Structured Educational visit to schools and training",o:"English Matters",u:"https://englishmatters.org/#"},
  {p:"Portugal",c:"Portugal",t:"Como hacer tu colegio más internacional",o:"Euneos",u:"https://www.euneoscourses.eu/"},
  {p:"Portugal",c:"Portugal",t:"How to make your school more international",o:"Euneos",u:""},
  {p:"Portugal",c:"Portugal",t:"ChatGPT - How to Handle AI in Schools",o:"Learning Together",u:"https://www.learning-together.eu/courses-training/"},
  {p:"Portugal",c:"Oporto",t:"Digital Technologies for the Creative Classroom",o:"Learning Together",u:"https://www.learning-together.eu/courses-training/?gclid=CjwKCAiAqY6tBhAtEiwAHeRopW5b2pbZkvJkxjTiJiUV721H3H1DkLJhyKe7SO-Oqy8kIim1u8Y1bhoCw7QQAvD_BwE"},
  {p:"Portugal",c:"Portugal",t:"Game Based Learning vs Gamification",o:"Learning Together",u:"https://www.learning-together.eu/courses-training/"},
  {p:"Portugal",c:"Portugal",t:"Https://ntredu.com/ka1-sao-miguel-azores-pt-outdoor-ed/",o:"New Teaching Resources (NTR)",u:"https://ntredu.com/ka1-sao-miguel-azores-pt-outdoor-ed/"},
  {p:"Reino Unido",c:"UK",t:"Creativity with Young Learners",o:"NILE",u:"https://www.nile-elt.com/"},
  {p:"Sin especificar",c:"Portugal",t:"Todos los relacionados con STEAM",o:"Buinho Education",u:"https://buinho.education/"},
  {p:"Sin especificar",c:"Finland",t:"structured courses about the Finnish Education System.",o:"Edufuture",u:"https://www.edufuture.eu/"},
  {p:"Sin especificar",c:"Francia",t:"LES TICE POUR L’APPRENTISSAGE ET L’ENSEIGNEMENT DES LANGUES",o:"French in Normandy · IH",u:"https://www.frenchinnormandy.com/french-teacher-training-erasmus/"},
  {p:"Sin especificar",c:"Finlandia",t:"Sistema educativo finlandés",o:"Sistema Educativo Finlandés",u:"https://www.sistemaeducativofinlandes.com/programa-fp-10-septiembre-2024"},
  {p:"Sin especificar",c:"Finlandia",t:"Sistema educativo finlandés,formación profesional CURSO EN ESPAÑOL",o:"Sistema Educativo Finlandés",u:"https://www.sistemaeducativofinlandes.com/info1"},
  {p:"Suecia",c:"Stockholm",t:"Structured Educational visit to schools and training",o:"English Matters",u:"https://englishmatters.org/"},
  {p:"Suecia",c:"Sweden",t:"Structured Educational visit to schools and training",o:"English Matters",u:"https://englishmatters.org/#"},
  {p:"Suecia",c:"Stockholm",t:"Structured educational visit to schools in Sweden, Stockholm",o:"English Matters",u:"https://englishmatters.org/#"},
  {p:"Suecia",c:"Estocolmo",t:"Take action-Go Green: How Eco-friendly Schools Can Shape a Better Future",o:"Motivated Learning for Everyone",u:""},
  {p:"Turquía",c:"Estambul",t:"New Technologies in the Classroom: educational apps, blended and flipped learning",o:"Educademy Prague",u:"http://educademyprague.com/"},
  {p:"Turquía",c:"Estambul",t:"New Technologies and Future Classrooms: Educational Apps, Blended Learning and Flipped Learning",o:"ITL Institute",u:"http://itl-institute.com/erasmuspluska1courses-new-technologies-in-the-classroom-educational-apps-blended-learning-and-flipped-learning.html"},
  {p:"Varias sedes",c:"",t:"Ai-and-critical-thinking",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/ai-and-critical-thinking/"},
  {p:"Varias sedes",c:"",t:"Artificial Intelligence for Education: Exploring the Frontiers of ICT",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/artificial-intelligence/"},
  {p:"Varias sedes",c:"Dublín",t:"Coding and Robotics made easy",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/intermediate-english/"},
  {p:"Varias sedes",c:"Dublín",t:"Ict-for-migrants",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/ict-for-migrants/"},
  {p:"Varias sedes",c:"",t:"Leadership-management-for-principals",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/leadership-management-for-principals/"},
  {p:"Varias sedes",c:"Amsterdam/Florencia",t:"Photo and Video Making in your Classroom: the Educational Power of Multimedia",o:"Europass Teacher Academy",u:"https://www.teacheracademy.eu/course/photo-video-making/"},
  {p:"Varias sedes",c:"Amsterdam/Grecia",t:"Gamificación",o:"Interact",u:"https://www.interact.gr/courses"},
  {p:"Varias sedes",c:"Ireland/ Iceland/Atenas",t:"Cursos outdoor and sports",o:"New Teaching Resources (NTR)",u:"https://ntredu.com/"}
];


// Páginas que no son cursos
var GENERICO = /^(about|contact|home|services|privacy|cookie|terms|blog|news|faq|legal|login|register|cart|shop|search|gallery|team|under maintenance|coming soon|page not found|404|thank you|subscribe|newsletter|checkout|basket|account|uncategorized|hello world|sample page|all courses|our courses|courses archive|course catalogue|site map|sitemap|accessibility|disclaimer|refund|payment|photos|videos|images|media|portfolio|events|testimonials|partners|staff|vacancies|jobs)\b/i;

// ---------------------------------------------------------------------------
// 5. PERFILES DE COMPETENCIA · búsqueda ES/EN por lo que se quiere observar
//    No describen talleres concretos: son intereses con los que se consulta.
// ---------------------------------------------------------------------------
var COMPETENCIAS = [
  {
    id: 'mecanizado',
    etiqueta: 'Fabricación mecánica y mecanizado',
    corto: 'Mecanizado',
    es: ['fabricacion mecanica', 'mecanizado', 'mecanica', 'torno', 'fresadora', 'fresado', 'taladrado', 'cnc', 'control numerico', 'arranque de viruta', 'soldadura', 'conformado', 'maquinaria'],
    en: ['mechanical manufacturing', 'machining', 'cnc', 'milling', 'turning', 'drilling', 'metal cutting', 'precision engineering', 'manufacturing', 'welding'],
    observa: [
      'Máquina y control que se usan de verdad (torno, fresadora, CNC) y su modelo',
      'Secuencia completa: plano, programa, utillaje, mecanizado y verificación',
      'Tolerancias y método de medida de la pieza',
      'Seguridad de máquina, gestión de viruta y refrigerante'
    ],
    pregunta: '¿Qué secuencia de mecanizado completa (plano, programa, utillaje, pieza y verificación) podríamos observar, con qué máquina y qué control?',
    transferencia: 'Reproducir en el taller del centro una secuencia completa de mecanizado con la misma lógica de plano, programa y verificación.'
  },
  {
    id: 'cadcam',
    etiqueta: 'CAD/CAM y diseño mecánico',
    corto: 'CAD/CAM',
    es: ['cad', 'cam', 'diseno mecanico', 'diseno', 'modelado', 'solidworks', 'fusion 360', 'catia', 'autocad', 'inventor', 'parametrico', 'planos'],
    en: ['cad', 'cam', 'computer aided design', 'computer aided manufacturing', 'solidworks', 'fusion 360', 'catia', 'autocad', 'inventor', 'parametric design', '3d modelling'],
    observa: [
      'Software y versión que se usan en el aula y en el taller',
      'Flujo CAD a CAM y postprocesador empleado',
      'Simulación previa y control de colisiones',
      'Cómo se gestionan planos, versiones y cambios de diseño'
    ],
    pregunta: '¿Qué flujo CAD-CAM utilizan (software, versión, postprocesador) y cómo lo conectan con la máquina?',
    transferencia: 'Montar en el centro un flujo CAD-CAM completo con simulación y postprocesado para una pieza del currículo.'
  },
  {
    id: 'metrologia',
    etiqueta: 'Metrología y control de calidad',
    corto: 'Metrología',
    es: ['metrologia', 'control de calidad', 'control dimensional', 'medicion', 'calibracion', 'tolerancia', 'maquina de medir por coordenadas', 'instrumentos de medida', 'verificacion dimensional'],
    en: ['metrology', 'quality control', 'measurement', 'calibration', 'tolerance', 'coordinate measuring', 'cmm', 'dimensional verification', 'quality assurance'],
    observa: [
      'Instrumentos y equipos de medida disponibles',
      'Plan de control de una pieza y criterios de aceptación',
      'Calibración y trazabilidad de los equipos',
      'Registro de resultados y tratamiento de no conformidades'
    ],
    pregunta: '¿Qué plan de control aplican a una pieza mecanizada y con qué instrumentos verifican tolerancias?',
    transferencia: 'Implantar un plan de control sencillo con hoja de registro para las piezas que ya se mecanizan en el centro.'
  },
  {
    id: 'mantenimiento',
    etiqueta: 'Mantenimiento electromecánico',
    corto: 'Mantenimiento',
    es: ['mantenimiento', 'electromecanica', 'electromecanico', 'automatizacion', 'plc', 'neumatica', 'hidraulica', 'electricidad', 'electronica', 'industria 4.0', 'predictivo', 'preventivo', 'instalaciones'],
    en: ['maintenance', 'electromechanical', 'automation', 'plc', 'pneumatics', 'hydraulics', 'electricity', 'electronics', 'industry 4.0', 'predictive maintenance', 'preventive maintenance'],
    observa: [
      'Tipos de avería y protocolo de intervención',
      'Documentación técnica y esquemas que usan',
      'Mantenimiento preventivo programado y registro',
      'Seguridad eléctrica y bloqueo de máquinas'
    ],
    pregunta: '¿Cómo organizan el mantenimiento preventivo y correctivo de una instalación electromecánica y qué documentación usan?',
    transferencia: 'Adaptar su protocolo de intervención y su hoja de mantenimiento preventivo a una instalación del centro.'
  },
  {
    id: 'energia',
    etiqueta: 'Energía y agua',
    corto: 'Energía',
    es: ['energia', 'renovable', 'solar', 'fotovoltaica', 'eolica', 'eficiencia energetica', 'agua', 'saneamiento', 'climatizacion', 'calefaccion', 'instalacion termica'],
    en: ['energy', 'renewable', 'solar', 'photovoltaic', 'wind', 'water', 'energy efficiency', 'hvac', 'heating', 'sanitation'],
    observa: [
      'Instalaciones reales que se pueden visitar y su escala',
      'Medición y monitorización del consumo',
      'Mantenimiento de la instalación y su seguridad',
      'Cálculo y dimensionado que enseñan al alumnado'
    ],
    pregunta: '¿Qué instalación energética real podríamos visitar y cómo la miden, la mantienen y la explican en clase?',
    transferencia: 'Incorporar una práctica de medición y análisis de consumo con datos reales al módulo de energía.'
  },
  {
    id: 'ia',
    etiqueta: 'Inteligencia artificial aplicada a la docencia y a la industria',
    corto: 'Inteligencia artificial',
    es: ['inteligencia artificial', 'aprendizaje automatico', 'vision artificial', 'modelos de lenguaje', 'chatgpt', 'machine learning', 'automatizacion inteligente'],
    en: ['artificial intelligence', 'machine learning', 'deep learning', 'computer vision', 'generative ai', 'large language model', 'chatgpt'],
    observa: [
      'Para qué se usa la Inteligencia artificial: docencia, diseño, mantenimiento o control de calidad',
      'Herramientas y límites que reconocen',
      'Cómo verifican resultados y evitan errores',
      'Protección de datos del alumnado'
    ],
    pregunta: '¿En qué tareas concretas usan Inteligencia artificial y cómo comprueban que el resultado es correcto?',
    transferencia: 'Diseñar una actividad de aula con Inteligencia artificial y un criterio explícito de verificación del resultado.'
  },
  {
    id: 'moldeo',
    etiqueta: 'Conformado y moldeo de metales y polímeros',
    corto: 'Conformado y moldeo',
    es: ['conformado y moldeo', 'inyeccion', 'polimero', 'plastico', 'fundicion', 'matriz', 'molde', 'extrusion', 'termoconformado', 'composite'],
    en: ['moulding', 'molding', 'injection', 'polymer', 'plastic', 'casting', 'die', 'mould', 'extrusion', 'thermoforming', 'composite'],
    observa: [
      'Proceso y máquina (inyección, soplado, fundición) que se pueden ver',
      'Diseño del molde y su mantenimiento',
      'Parámetros de proceso y control de calidad de la pieza',
      'Materiales, reciclado y seguridad'
    ],
    pregunta: '¿Qué proceso de conformado y moldeo podríamos observar, con qué máquina y qué parámetros controlan?',
    transferencia: 'Añadir al taller una práctica de conformado y moldeo o análisis de una pieza moldeada con su ficha de parámetros.'
  }
];

// ---------------------------------------------------------------------------
// 6. EVIDENCIAS DOCUMENTALES · anuncios, precedentes y documentos oficiales
//    Comprobadas el 1 de diciembre de 2026. Un anuncio no es una plaza.
// ---------------------------------------------------------------------------
var EVIDENCIAS = [
  {
    id: 'ev:reciprocidad-tecnicos',
    titulo: 'Anuncio de un centro técnico que busca socio KA122 VET con reciprocidad',
    pais: 'Sin país',
    tipo: 'anuncio',
    url: 'https://school-education.ec.europa.eu/en/connect/partner-search/looking-partner-technical-schools-erasmus-ka122-vet-mobility-funded-project',
    categoria: 'reciproco',
    fuerza: 'explicita',
    estadoAcceso: 'indexado',
    fecha: '2026-12-01',
    fuente: 'European School Education Platform · partner search',
    resumen: 'Anuncio de búsqueda de socio en el que se ofrece reciprocidad. No publica una plaza, fechas ni taller. El acceso directo devolvió 403 (muro anti-bot): solo se constató el contenido indexado, no la página abierta.',
    especialidades: ['mecanizado'],
    observa: 'Preguntar por reciprocidad real, fechas y qué centro recibiría a cada parte.'
  },
  {
    id: 'ev:demanda-cad-ia',
    titulo: 'Anuncio de propuesta KA122 VET sobre CAD e Inteligencia artificial en componentes mecánicos',
    pais: 'Sin país',
    tipo: 'anuncio',
    url: 'https://school-education.ec.europa.eu/en/connect/partner-search/erasmus-ka122-vet-project-proposal-cad-ai-journey-mechanical-component-towards-smart-manufacturing',
    categoria: 'busca_anfitrion',
    fuerza: 'explicita',
    estadoAcceso: 'indexado',
    fecha: '2026-12-01',
    fuente: 'European School Education Platform · partner search',
    resumen: 'Demanda de socios para una propuesta de proyecto sobre CAD, Inteligencia artificial y fabricación inteligente. Es una búsqueda de socios, no una oferta de acogida ni una plaza. Acceso directo con 403; solo contenido indexado.',
    especialidades: ['cadcam', 'ia', 'mecanizado'],
    observa: 'Solo tiene sentido si se busca consorcio para un proyecto, no una estancia.'
  },
  {
    id: 'ev:mcast-prospecto',
    titulo: 'Prospecto MCAST 2024-2025 (PDF)',
    pais: 'Malta',
    tipo: 'programa',
    url: 'https://mcast.edu.mt/wp-content/uploads/2201_MCAST-Prospectus_170x240mm_Web-file.pdf',
    categoria: 'desconocida',
    fuerza: 'implicita',
    estadoAcceso: 'comprobado',
    fecha: '2026-12-01',
    fuente: 'MCAST · Prospectus 2024-2025',
    resumen: 'Documento de programas del curso 2024-25. Confirma los departamentos del Institute of Engineering and Transport (Mechanical, Electrical and Electronics, Aviation Maintenance, Automotive, Building and Construction, Maritime), pero es evidencia histórica: no acredita disponibilidad actual ni un taller concreto.',
    especialidades: ['mecanizado', 'mantenimiento', 'cadcam'],
    observa: 'Sirve para nombrar los departamentos, no para citar plazas ni fechas.'
  },
  {
    id: 'ev:mcast-precedente',
    titulo: 'Job shadowing organizado en MCAST (octubre de 2022)',
    pais: 'Malta',
    tipo: 'precedente',
    url: 'https://intervetwb.net/sr/intervet-wb-job-shadowing-organised-at-mcast-in-malta/',
    categoria: 'precedente',
    fuerza: 'explicita',
    estadoAcceso: 'comprobado',
    fecha: '2026-12-01',
    fuente: 'INTERVET WB · 26 de octubre de 2022',
    resumen: 'MCAST acogió una semana de job shadowing con veinte directores y profesores de seis países: observación de cómo se planifican y imparten las clases de FP, sesiones de departamentos y visita a socios industriales. Es un precedente, no una garantía de acceso a taller ni de plaza.',
    especialidades: ['mecanizado', 'mantenimiento'],
    observa: 'Citar como precedente al pedir fechas y taller; no como compromiso de acogida.'
  },
  {
    id: 'ev:guia-vet',
    titulo: 'Guía del programa Erasmus+ · movilidad de alumnado y personal de FP',
    pais: 'Sin país',
    tipo: 'normativa',
    url: 'https://erasmus-plus.ec.europa.eu/programme-guide/part-b/key-action-1/vet-learners-and-staff',
    categoria: 'desconocida',
    fuerza: 'implicita',
    estadoAcceso: 'comprobado',
    fecha: '2026-12-01',
    fuente: 'Comisión Europea · Guía del programa',
    resumen: 'Marco oficial: job shadowing de 2 a 60 días y cursos de 2 a 10 días; el job shadowing exige identificar a un mentor principal en la entidad de acogida. Las actividades entrantes no crean por sí mismas un intercambio bidireccional.',
    especialidades: [],
    observa: 'Usar para fijar duración, mentor y condiciones antes de pedir fechas.'
  }
];

// Importes de referencia de la guía vigente. No sustituyen a la tabla oficial
// ni a la resolución de la agencia nacional: son un punto de partida editable.
var AYUDA_OFICIAL = {
  anio: 2026,
  enlace: 'https://erasmus-plus.ec.europa.eu/programme-guide/part-b/key-action-1/vet-learners-and-staff',
  fuente: 'Guía del programa Erasmus+ 2026 · KA1 FP',
  nota: 'Importes unitarios de referencia. Cada agencia nacional fija las tarifas exactas de su convocatoria; compruébalas antes de presupuestar.',
  viaje: [
    { km: '10–99', verde: 56, normal: 28 },
    { km: '100–499', verde: 285, normal: 211 },
    { km: '500–1999', verde: 417, normal: 309 },
    { km: '2000–2999', verde: 535, normal: 395 },
    { km: '3000–3999', verde: 785, normal: 580 },
    { km: '4000–7999', verde: 1188, normal: 1188 },
    { km: '8000 o más', verde: 1735, normal: 1735 }
  ],
  manutencion: {
    personal: { g1: [107, 191], g2: [95, 169], g3: [84, 148] },
    alumnado: { g1: [48, 127], g2: [41, 110], g3: [36, 93] }
  },
  cursoPorDia: 80,
  visitaPreparatoria: 680,
  inclusion: 125,
  duracion: { jobShadowing: '2 a 60 días', cursos: '2 a 10 días', docencia: '2 a 365 días' }
};

// ---------------------------------------------------------------------------
// 7. FICHAS UNIFICADAS · una sola estructura para todos los países
// ---------------------------------------------------------------------------
function contieneTermino_(textoNorm, terminoNorm) {
  if (!textoNorm || !terminoNorm) return false;
  var esc = String(terminoNorm).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return new RegExp('(^|[^a-z0-9])' + esc + '([^a-z0-9]|$)').test(textoNorm);
}

function fragmentoCon_(texto, terminoNorm) {
  var t = String(texto || '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  var partes = t.split(/(?:\u2022|;|\.\s+)/);
  for (var i = 0; i < partes.length; i++) {
    if (contieneTermino_(normalizar(partes[i]), terminoNorm)) {
      var s = partes[i].trim();
      return s.length > 240 ? s.slice(0, 237) + '…' : s;
    }
  }
  return t.length > 240 ? t.slice(0, 237) + '…' : t;
}

function detectarEspecialidades_(campos) {
  var out = [];
  COMPETENCIAS.forEach(function (c) {
    var terminos = c.es.concat(c.en);
    var hallado = null;
    for (var i = 0; i < campos.length && !hallado; i++) {
      var norm = normalizar(campos[i].texto);
      for (var j = 0; j < terminos.length; j++) {
        var tn = normalizar(terminos[j]);
        if (contieneTermino_(norm, tn)) {
          hallado = {
            termino: terminos[j],
            campo: campos[i].campo,
            fragmento: fragmentoCon_(campos[i].texto, tn)
          };
          break;
        }
      }
    }
    if (hallado) {
      out.push({
        competencia: c.id,
        etiqueta: c.etiqueta,
        termino: hallado.termino,
        campo: hallado.campo,
        fragmento: hallado.fragmento
      });
    }
  });
  return out;
}

var REGLAS_OFERTA = [
  {
    categoria: 'desconocida', fuerza: 'explicita',
    re: /no (se )?(especifica|consta|detalla|publica|identifica)[^.]{0,90}(movilidad entrante|incoming|acogida|oferta)/i,
    motivo: 'La fuente advierte que no especifica movilidad entrante ni oferta de acogida.'
  },
  {
    categoria: 'desconocida', fuerza: 'explicita',
    re: /no constituye[^.]{0,90}oferta de acogida|no acredita[^.]{0,60}(plaza|oferta)|no es una oferta de acogida/i,
    motivo: 'El registro identifica la entidad, pero advierte que no acredita una oferta de acogida.'
  },
  {
    categoria: 'desconocida', fuerza: 'explicita',
    re: /no consta oferta|no publica una oferta|no se identifica una oferta|sin oferta (tecnica|erasmus)|no consta (una )?oferta/i,
    motivo: 'La fuente revisada no publica una oferta de acogida.'
  },
  {
    categoria: 'busca_anfitrion', fuerza: 'explicita', positiva: true,
    re: /busca (socios|anfitri)|buscar socios|partner search|looking for (a )?partner|demanda de socios|socios para|propuesta de proyecto/i,
    motivo: 'Es una búsqueda de socios o una propuesta de proyecto: una demanda, no una plaza.'
  },
  {
    categoria: 'reciproco', fuerza: 'explicita', positiva: true,
    re: /reciproc|intercambio (de|entre)|two-way|bidireccional/i,
    motivo: 'Plantea intercambio recíproco; no equivale a una plaza de acogida.'
  },
  {
    categoria: 'precedente', fuerza: 'explicita', positiva: true,
    re: /precedente|ya (ha )?acogido|organised at|acogio .*20\d\d|job shadowing .*20\d\d/i,
    motivo: 'Hay un precedente documentado, no una disponibilidad actual.'
  },
  {
    categoria: 'acogida', fuerza: 'explicita', positiva: true,
    re: /acoge (alumnado|estudiantes|movilidades|grupos)|acoger movilidades|oferta (publicada )?(de|para) (acogida|movilidad)|movilidades entrantes|acogida publicada|hosting (de|for)/i,
    motivo: 'Publica acogida de participantes; faltan fechas, taller y costes por escrito.'
  },
  {
    categoria: 'acogida', fuerza: 'implicita', positiva: true,
    re: /incoming|estudiantes entrantes|movilidad entrante/i,
    motivo: 'Tiene página de estudiantes entrantes; no implica plaza ni taller disponible.'
  },
  {
    categoria: 'desconocida', fuerza: 'explicita',
    re: /outgoing|saliente|envia (estudiantes|alumnado)|movilidad saliente/i,
    motivo: 'Solo se documenta movilidad saliente; no consta acogida entrante.'
  }
];

function esNegada_(texto, indice) {
  var t = String(texto || '');
  var ini = Math.max(t.lastIndexOf('.', indice), t.lastIndexOf(';', indice), t.lastIndexOf('\u2022', indice)) + 1;
  var frag = t.slice(ini, indice);
  return /(^|[^a-z])(no|sin|ni|tampoco|nunca)\s+[^.]{0,60}$/i.test(frag);
}

function clasificarOferta_(campos) {
  for (var r = 0; r < REGLAS_OFERTA.length; r++) {
    var regla = REGLAS_OFERTA[r];
    for (var i = 0; i < campos.length; i++) {
      var t = String(campos[i].texto || '');
      var m = t.match(regla.re);
      if (m) {
        if (regla.positiva && esNegada_(t, m.index)) continue;
        return {
          categoria: regla.categoria,
          etiqueta: etiquetaOferta_(regla.categoria),
          fuerza: regla.fuerza,
          motivo: regla.motivo,
          evidencia: { campo: campos[i].campo, fragmento: fragmentoCon_(t, normalizar(m[0])) },
          regla: r
        };
      }
    }
  }
  return {
    categoria: 'desconocida',
    etiqueta: etiquetaOferta_('desconocida'),
    fuerza: 'explicita',
    motivo: 'No se ha podido clasificar con el texto disponible: hay que preguntar.',
    evidencia: null,
    regla: -1
  };
}

function etiquetaOferta_(c) {
  return {
    acogida: 'Oferta de acogida',
    reciproco: 'Intercambio recíproco',
    busca_anfitrion: 'Busca anfitrión o socio',
    precedente: 'Precedente histórico',
    desconocida: 'Categoría desconocida'
  }[c] || 'Categoría desconocida';
}

function detectarIdioma_(campos, pais) {
  var mapa = [
    ['en', /english|ingles|in english|taught in english/i],
    ['es', /espanol|spanish|en espanol/i],
    ['fr', /french|frances|en francais/i],
    ['it', /italian|italiano/i],
    ['de', /german|aleman|deutsch/i],
    ['pt', /portuguese|portugues/i],
    ['pl', /polish|polaco/i],
    ['mt', /maltese|maltes/i]
  ];
  for (var i = 0; i < campos.length; i++) {
    for (var j = 0; j < mapa.length; j++) {
      var m = String(campos[i].texto || '').match(mapa[j][1]);
      if (m) {
        return {
          valor: mapa[j][0],
          estado: 'confirmado',
          evidencia: fragmentoCon_(campos[i].texto, normalizar(m[0])),
          campo: campos[i].campo,
          fuente: '',
          fecha: ''
        };
      }
    }
  }
  if (normalizar(pais) === 'espana') {
    return { valor: 'es', estado: 'inferido', evidencia: 'País hispanohablante; no se ha comprobado el idioma de la actividad.', campo: 'país', fuente: '', fecha: '' };
  }
  return { valor: '', estado: 'desconocido', evidencia: 'La fuente revisada no indica el idioma.', campo: '', fuente: '', fecha: '' };
}

function detectarCoste_(campos) {
  var mencionados = [];
  var re = /(\d{1,3}(?:[.\s]\d{3})*(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(?:€|eur|euros?)\b/gi;
  campos.forEach(function (c) {
    var t = String(c.texto || '');
    var m;
    re.lastIndex = 0;
    while ((m = re.exec(t)) !== null && mencionados.length < 6) {
      mencionados.push({ importe: m[1], moneda: 'EUR', fragmento: fragmentoCon_(t, normalizar(m[0])) });
    }
  });
  return {
    estado: mencionados.length ? 'mencion_sin_desglose' : 'sin_datos',
    mencionados: mencionados,
    modulos: { matricula: null, gestion: null, alojamiento: null, viaje: null, transporte_local: null },
    moneda: 'EUR',
    subtotal: null,
    incompleto: true,
    tope: 1500,
    fuente: '',
    fecha: ''
  };
}

function clasificarEncaje_(tipo) {
  if (tipo === 'instituto') {
    return { nivel: 'alto', etiqueta: 'Encaje FP alto', motivo: 'Instituto público de FP: misma naturaleza que el centro que envía.' };
  }
  if (tipo === 'universidad') {
    return { nivel: 'condicionado', etiqueta: 'Encaje condicionado', motivo: 'Universidad: exige aceptación del perfil de CFGS y coordinación de departamento.' };
  }
  if (tipo === 'intermediaria') {
    return { nivel: 'condicionado', etiqueta: 'Encaje condicionado', motivo: 'Intermediaria: depende de la empresa y del taller que se concrete.' };
  }
  if (tipo === 'organizadora') {
    return { nivel: 'bajo', etiqueta: 'Encaje FP bajo', motivo: 'Organizadora de cursos: formación para profesorado, no acogida en taller.' };
  }
  return { nivel: 'desconocido', etiqueta: 'Encaje sin determinar', motivo: 'No hay tipo de entidad registrado.' };
}

function detectarExperiencia_(campos) {
  for (var i = 0; i < campos.length; i++) {
    var t = String(campos[i].texto || '');
    var m = t.match(/(?:ha acogido|acogio|experiencia|precedente|movilidades? (?:de|con) [^.]{0,40}20\d\d)[^.]{0,160}/i);
    if (m) {
      return { estado: 'documentada', detalle: fragmentoCon_(t, normalizar(m[0])), fuente: '', fecha: '' };
    }
  }
  return { estado: 'sin_datos', detalle: 'No consta experiencia previa de acogida en la fuente revisada.', fuente: '', fecha: '' };
}

/** Servicio declarado de una entidad del directorio, buscada por dominio o nombre. */
function ofertaDeEntidad_(nombre, web) {
  var d = String(web || '').replace(/^https?:\/\/(www\.)?/, '').split('/')[0].toLowerCase();
  var n = normalizar(nombre || '');
  for (var i = 0; i < ENTIDADES.length; i++) {
    var e = ENTIDADES[i];
    var de = String(e.web || '').replace(/^https?:\/\/(www\.)?/, '').split('/')[0].toLowerCase();
    if (d && de && d === de) return e.ofrece || '';
    if (n && normalizar(e.nombre) === n) return e.ofrece || '';
    if (n && normalizar(e.nombre).indexOf(n) === 0 && n.length > 8) return e.ofrece || '';
  }
  return '';
}

function crearFicha_(x) {
  var campos = [
    { campo: 'nombre', texto: x.nombre },
    { campo: 'detalle', texto: x.detalle },
    { campo: 'observación', texto: x.ofertaTexto },
    { campo: 'uso recomendado', texto: x.usoTexto },
    { campo: 'perfil', texto: x.perfiles }
  ].filter(function (c) { return c.texto && String(c.texto).trim(); });

  var f = {
    id: x.id,
    origen: x.origen,
    nombre: x.nombre,
    detalle: x.detalle || '',
    pais: x.pais || '',
    ciudad: x.ciudad || '',
    tipo: x.tipo || '',
    web: x.web || '',
    emails: x.emails || [],
    telefono: x.telefono || '',
    oid: x.oid || '',
    fuente: x.fuente || '',
    fecha: x.fecha || '',
    ofrece: x.ofrece || '',
    oferta: clasificarOferta_(campos),
    especialidades: detectarEspecialidades_(campos),
    idioma: detectarIdioma_(campos, x.pais),
    edicion: {
      estado: 'sin_verificar',
      etiqueta: 'Sin fechas verificadas',
      detalle: 'No se ha comprobado una edición con fechas publicadas.',
      fuente: x.fuente || '',
      fecha: x.fecha || ''
    },
    disponibilidad: {
      estado: 'por_confirmar',
      etiqueta: 'Posible anfitrión · por confirmar',
      detalle: 'La ficha acredita la entidad, no una plaza ni una fecha de acogida.',
      fuente: x.fuente || '',
      fecha: x.fecha || ''
    },
    coste: detectarCoste_(campos),
    encajeFP: clasificarEncaje_(x.tipo),
    enlaces: [],
    ayuda: '',
    sede: {
      texto: x.ciudad || '',
      estado: x.ciudad ? 'sin_comprobar' : 'sin_datos',
      detalle: x.ciudad ? 'Ciudad del registro; no se ha comprobado el taller.' : 'No consta sede o taller en el registro.',
      fuente: x.fuente || '',
      fecha: x.fecha || ''
    },
    experiencia: detectarExperiencia_(campos),
    campos: campos
  };

  if (x.web) {
    f.enlaces.push({
      tipo: 'portada',
      url: x.web,
      etiqueta: 'Portada de la entidad',
      estado: 'sin_comprobar',
      fecha: '',
      nota: 'URL del registro; no revalidada en esta versión.'
    });
  }
  return f;
}

function crearFichaEvidencia_(ev) {
  var campos = [
    { campo: 'resumen', texto: ev.resumen },
    { campo: 'título', texto: ev.titulo }
  ];
  var f = {
    id: ev.id,
    origen: 'evidencia',
    nombre: ev.titulo,
    detalle: '',
    pais: ev.pais || 'Sin país',
    ciudad: '',
    tipo: ev.tipo,
    web: '',
    emails: [],
    telefono: '',
    oid: '',
    fuente: ev.fuente || '',
    fecha: ev.fecha || '',
    oferta: {
      categoria: ev.categoria,
      etiqueta: etiquetaOferta_(ev.categoria),
      fuerza: ev.fuerza || 'explicita',
      motivo: ev.resumen,
      evidencia: { campo: 'resumen', fragmento: ev.resumen },
      regla: -2
    },
    especialidades: (ev.especialidades || []).map(function (id) {
      var c = null;
      COMPETENCIAS.forEach(function (x) { if (x.id === id) c = x; });
      return {
        competencia: id,
        etiqueta: c ? c.etiqueta : id,
        termino: c ? c.etiqueta : id,
        campo: 'resumen',
        fragmento: ev.resumen
      };
    }),
    idioma: { valor: '', estado: 'desconocido', evidencia: 'No se ha comprobado el idioma.', campo: '', fuente: '', fecha: '' },
    edicion: ev.tipo === 'programa'
      ? { estado: 'caducada', etiqueta: 'Edición caducada', detalle: 'Documento del curso 2024-2025: ya ha terminado.', fuente: ev.fuente, fecha: ev.fecha }
      : { estado: 'sin_fechas_publicadas', etiqueta: 'Sin fechas publicadas', detalle: 'El documento no publica fechas de edición.', fuente: ev.fuente, fecha: ev.fecha },
    disponibilidad: {
      estado: 'por_confirmar',
      etiqueta: 'No es una plaza',
      detalle: ev.tipo === 'anuncio' ? 'Es un anuncio de búsqueda de socios, no una oferta de acogida.' : 'Es un documento de contexto, no una disponibilidad.',
      fuente: ev.fuente,
      fecha: ev.fecha
    },
    coste: {
      estado: 'sin_datos', mencionados: [], modulos: { matricula: null, gestion: null, alojamiento: null, viaje: null, transporte_local: null },
      moneda: 'EUR', subtotal: null, incompleto: true, tope: 1500, fuente: '', fecha: ''
    },
    encajeFP: clasificarEncaje_(''),
    enlaces: [{
      tipo: ev.tipo === 'programa' ? 'programa' : ev.tipo === 'precedente' ? 'precedente' : 'anuncio',
      url: ev.url,
      etiqueta: ev.tipo === 'programa' ? 'Documento de programas' : ev.tipo === 'precedente' ? 'Precedente documentado' : 'Anuncio original',
      estado: ev.estadoAcceso || 'sin_comprobar',
      fecha: ev.fecha || '',
      nota: ev.estadoAcceso === 'indexado'
        ? 'Acceso directo no comprobado (403). Solo se constató el contenido indexado.'
        : ev.estadoAcceso === 'comprobado' ? 'Enlace abierto y contenido revisado.' : 'Sin comprobar.'
    }],
    ayuda: '',
    sede: { texto: '', estado: 'sin_datos', detalle: 'No aplica: es un documento.', fuente: '', fecha: '' },
    experiencia: { estado: 'sin_datos', detalle: 'No aplica: es un documento.', fuente: '', fecha: '' },
    campos: campos
  };
  return f;
}

var FICHAS = (function () {
  var out = [];
  DOSIERES.forEach(function (d) {
    out.push(crearFicha_({
      id: 'd:' + d.p + ':' + d.f,
      origen: 'dosier',
      nombre: d.n,
      detalle: d.d || '',
      pais: d.p,
      ciudad: '',
      tipo: d.t,
      web: d.w || '',
      emails: d.e || [],
      telefono: '',
      oid: '',
      ofertaTexto: d.o || '',
      usoTexto: d.m || '',
      perfiles: '',
      ofrece: ofertaDeEntidad_(d.n, d.w),
      fuente: 'Dosier de revisión documental',
      fecha: '2026-11-08'
    }));
  });
  ENTIDADES.forEach(function (e) {
    out.push(crearFicha_({
      id: 'e:' + e.id,
      origen: 'directorio',
      nombre: e.nombre,
      detalle: '',
      pais: e.pais,
      ciudad: e.ciudad || '',
      tipo: e.tipo,
      web: e.web || e.url || '',
      emails: e.emails || [],
      telefono: e.telefono || '',
      oid: e.oid || '',
      ofertaTexto: e.nota || '',
      usoTexto: '',
      perfiles: e.perfiles || '',
      ofrece: e.ofrece || '',
      fuente: 'Directorio propio',
      fecha: ''
    }));
  });
  EVIDENCIAS.forEach(function (ev) { out.push(crearFichaEvidencia_(ev)); });
  aplicarEvidencias_(out);
  return out;
})();

function aplicarEvidencias_(fichas) {
  fichas.forEach(function (f) {
    if (f.id !== 'e:mcast') return;
    f.enlaces = [
      {
        tipo: 'portada', url: 'https://mcast.edu.mt', etiqueta: 'Portada de MCAST',
        estado: 'comprobado', fecha: '2026-12-01', nota: 'Dominio comprobado: responde 200.'
      },
      {
        tipo: 'programa',
        url: 'https://mcast.edu.mt/wp-content/uploads/2201_MCAST-Prospectus_170x240mm_Web-file.pdf',
        etiqueta: 'Prospecto 2024-2025 (PDF)',
        estado: 'comprobado', fecha: '2026-12-01',
        nota: 'Programas del curso 2024-25: evidencia histórica, no disponibilidad actual.'
      },
      {
        tipo: 'precedente',
        url: 'https://intervetwb.net/sr/intervet-wb-job-shadowing-organised-at-mcast-in-malta/',
        etiqueta: 'Job shadowing en MCAST, octubre de 2022',
        estado: 'comprobado', fecha: '2026-12-01',
        nota: 'Precedente documentado; no acredita acceso a taller ni plaza actual.'
      }
    ];
    f.edicion = {
      estado: 'caducada',
      etiqueta: 'Edición caducada',
      detalle: 'El prospecto disponible es del curso 2024-2025 y ya ha terminado. No hay edición vigente comprobada.',
      fuente: 'Prospecto MCAST 2024-2025',
      fecha: '2026-12-01'
    };
    f.disponibilidad = {
      estado: 'por_confirmar',
      etiqueta: 'Posible anfitrión · por confirmar',
      detalle: 'Hay una oficina Erasmus+ y un precedente de job shadowing en 2022, pero no consta disponibilidad actual ni taller concreto.',
      fuente: 'INTERVET WB, 26 de octubre de 2022',
      fecha: '2026-12-01'
    };
    f.experiencia = {
      estado: 'documentada',
      detalle: 'En octubre de 2022 acogió una semana de job shadowing con veinte directores y profesores de seis países: observación de clases, sesiones de departamentos y visita a socios industriales.',
      fuente: 'INTERVET WB, 26 de octubre de 2022',
      fecha: '2026-12-01'
    };
    f.oferta = {
      categoria: 'desconocida',
      etiqueta: etiquetaOferta_('desconocida'),
      fuerza: 'explicita',
      motivo: 'El registro identifica la entidad y su oficina Erasmus+, pero no publica una oferta de acogida con fechas ni taller concreto.',
      evidencia: {
        campo: 'perfil',
        fragmento: 'Instituto público de FP con Mechanical, Electrical and Electronics, Aviation Maintenance, Automotive, Building and Construction y Maritime Studies; el registro no fija fechas ni taller de acogida.'
      },
      regla: -3
    };
    f.sede = {
      texto: 'Paola (campus principal)',
      estado: 'sin_comprobar',
      detalle: 'El campus principal consta en el prospecto; el taller concreto que se visitaría no está confirmado.',
      fuente: 'Prospecto MCAST 2024-2025',
      fecha: '2026-12-01'
    };
  });
}

// ---------------------------------------------------------------------------
// 8. COBERTURA REAL DE DATOS
// ---------------------------------------------------------------------------
function calcularCobertura_() {
  var total = FICHAS.length;
  var c = {
    total: total,
    porPais: {},
    porOrigen: {},
    conWeb: 0,
    conEmail: 0,
    conEspecialidad: 0,
    conOfertaClasificada: 0,
    conEdicionFechada: 0,
    conCoste: 0,
    conIdioma: 0,
    conEnlaceDirecto: 0,
    conSede: 0,
    conExperiencia: 0,
    porTipo: {}
  };
  FICHAS.forEach(function (f) {
    c.porPais[f.pais] = (c.porPais[f.pais] || 0) + 1;
    c.porOrigen[f.origen] = (c.porOrigen[f.origen] || 0) + 1;
    c.porTipo[f.tipo] = (c.porTipo[f.tipo] || 0) + 1;
    if (f.web) c.conWeb++;
    if ((f.emails || []).length) c.conEmail++;
    if ((f.especialidades || []).length) c.conEspecialidad++;
    if (f.oferta.categoria !== 'desconocida') c.conOfertaClasificada++;
    if (f.edicion.estado === 'anunciada' || f.edicion.estado === 'caducada') c.conEdicionFechada++;
    if (f.coste.estado !== 'sin_datos') c.conCoste++;
    if (f.idioma.estado !== 'desconocido') c.conIdioma++;
    if ((f.enlaces || []).some(function (e) {
      return e.tipo !== 'portada' && e.tipo !== 'anuncio' && e.tipo !== 'normativa';
    })) c.conEnlaceDirecto++;
    if (f.sede.estado !== 'sin_datos') c.conSede++;
    if (f.experiencia.estado === 'documentada') c.conExperiencia++;
  });
  function pct(n) { return total ? Math.round(n * 100 / total) : 0; }
  c.pct = {
    web: pct(c.conWeb), email: pct(c.conEmail), especialidad: pct(c.conEspecialidad),
    oferta: pct(c.conOfertaClasificada), edicion: pct(c.conEdicionFechada),
    coste: pct(c.conCoste), idioma: pct(c.conIdioma), enlaceDirecto: pct(c.conEnlaceDirecto),
    sede: pct(c.conSede), experiencia: pct(c.conExperiencia)
  };
  c.pendientes = {
    edicion: total - c.conEdicionFechada,
    coste: total - c.conCoste,
    idioma: total - c.conIdioma,
    enlaceDirecto: total - c.conEnlaceDirecto,
    experiencia: total - c.conExperiencia
  };
  return c;
}

var COBERTURA = calcularCobertura_();

// ---------------------------------------------------------------------------
// 9. BÚSQUEDA POR COMPETENCIAS (ES/EN) CON EXPLICACIÓN DE CADA COINCIDENCIA
// ---------------------------------------------------------------------------
function etiquetaEdicion_(e) {
  return {
    anunciada: 'Edición anunciada',
    sin_fechas_publicadas: 'Sin fechas publicadas',
    caducada: 'Edición caducada',
    sin_verificar: 'Sin fechas verificadas'
  }[e] || 'Sin fechas verificadas';
}

function textoCoste_(f, tope) {
  var sub = f.coste.subtotal;
  if (sub === null || sub === undefined) {
    return f.coste.estado === 'mencion_sin_desglose'
      ? 'Importe mencionado sin desglose (no significa gratis)'
      : 'Sin coste publicado (no significa gratis)';
  }
  return sub + ' € conocidos · incompleto' + (sub > tope ? ' · supera el tope' : '');
}

function buscarPorCompetencias(consulta, filtros) {
  filtros = filtros || {};
  var incluir = filtros.incluirDesconocidos !== false;
  var tope = Number(filtros.tope) > 0 ? Number(filtros.tope) : 1500;
  var pais = String(filtros.pais || 'todos');
  var idioma = String(filtros.idioma || 'todos');
  var fechas = String(filtros.fechas || 'todos');
  var presupuesto = String(filtros.presupuesto || 'todos');
  var encaje = String(filtros.encaje || 'todos');
  var tipo = String(filtros.tipo || 'todos');
  var modalidad = String(filtros.modalidad || 'todos');
  var marcas = filtros.competencias || [];

  consulta = String(consulta || '').trim().slice(0, 120);
  var terminos = normalizar(consulta).split(/\s+/).filter(function (t) { return t.length > 1; });

  // Competencias activas: las marcadas y las que aparecen en la consulta.
  var activas = {};
  marcas.forEach(function (m) { activas[m] = true; });
  COMPETENCIAS.forEach(function (c) {
    var todos = c.es.concat(c.en);
    for (var i = 0; i < todos.length; i++) {
      if (contieneTermino_(normalizar(consulta), normalizar(todos[i]))) { activas[c.id] = true; break; }
    }
  });

  if (!terminos.length && !Object.keys(activas).length) {
    return {
      consulta: consulta, hits: [], total: 0, filtros: filtros, tope: tope,
      aviso: 'Escribe un término o marca un perfil de competencia.'
    };
  }

  var hits = [];
  FICHAS.forEach(function (f) {
    var coincidencias = [];
    var vistos = {};

    function anadir(termino, campo, fragmento, competencia) {
      var k = normalizar(termino) + '|' + campo;
      if (vistos[k]) return;
      vistos[k] = true;
      coincidencias.push({ termino: termino, campo: campo, fragmento: fragmento, competencia: competencia || '' });
    }

    // Términos libres sobre los campos de la ficha.
    terminos.forEach(function (t) {
      f.campos.forEach(function (c) {
        if (coincidencias.length >= 6) return;
        if (contieneTermino_(normalizar(c.texto), t)) {
          anadir(t, c.campo, fragmentoCon_(c.texto, t));
        }
      });
    });

    // Competencias activas: solo si hay evidencia textual en la ficha.
    Object.keys(activas).forEach(function (id) {
      (f.especialidades || []).forEach(function (esp) {
        if (esp.competencia === id && coincidencias.length < 8) {
          anadir(esp.etiqueta, esp.campo, esp.fragmento, id);
        }
      });
    });

    if (!coincidencias.length) return;

    // Filtros. Los desconocidos se incluyen salvo que se desmarquen.
    if (pais !== 'todos' && f.pais !== pais) return;
    if (tipo !== 'todos' && f.tipo !== tipo) return;
    if (modalidad !== 'todos') {
      var esCurso = (f.tipo === 'programa' || f.tipo === 'curso');
      var esAnfitrion = (f.tipo === 'instituto' || f.tipo === 'universidad' || f.tipo === 'intermediaria');
      if (modalidad === 'curso' && !esCurso) return;
      if (modalidad === 'shadowing' && !esAnfitrion) return;
    }

    if (idioma !== 'todos') {
      var esDesconocido = f.idioma.estado === 'desconocido';
      if (idioma === 'desconocido') {
        if (!esDesconocido) return;
      } else {
        if (f.idioma.valor !== idioma) {
          if (esDesconocido && !incluir) return;
          if (!esDesconocido) return;
        }
      }
    }

    if (fechas !== 'todos') {
      var est = f.edicion.estado;
      if (fechas === 'con_fecha') {
        if (est !== 'anunciada' && est !== 'caducada') return;
      } else if (fechas === 'sin_fechas') {
        if (est !== 'sin_fechas_publicadas') return;
      } else if (fechas === 'sin_verificar') {
        if (est !== 'sin_verificar') return;
      }
    }

    if (presupuesto !== 'todos') {
      var sub = f.coste.subtotal;
      if (presupuesto === 'hasta_tope') {
        if (sub === null || sub === undefined || sub > tope) {
          if (sub === null && incluir && f.coste.estado === 'sin_datos') { /* se queda, marcado */ }
          else return;
        }
      } else if (presupuesto === 'sobre_tope') {
        if (sub === null || sub === undefined || sub <= tope) return;
      } else if (presupuesto === 'sin_precio') {
        if (f.coste.estado !== 'sin_datos') return;
      }
    }

    if (encaje !== 'todos') {
      if (f.encajeFP.nivel !== encaje) {
        if (f.encajeFP.nivel === 'desconocido' && incluir) { /* se queda */ }
        else return;
      }
    }

    var puntos = coincidencias.length * 2;
    if (f.nombre && terminos.some(function (t) { return contieneTermino_(normalizar(f.nombre), t); })) puntos += 3;
    if (f.oferta.categoria === 'acogida') puntos += 2;

    hits.push({
      id: f.id,
      titulo: f.nombre + (f.detalle ? ' · ' + f.detalle : ''),
      nombre: f.nombre,
      pais: f.pais,
      ciudad: f.ciudad,
      tipo: f.tipo,
      origen: f.origen,
      web: f.web,
      emails: f.emails,
      oferta: f.oferta,
      edicion: f.edicion,
      coste: { estado: f.coste.estado, subtotal: f.coste.subtotal, texto: textoCoste_(f, tope), mencionados: f.coste.mencionados },
      encajeFP: f.encajeFP,
      disponibilidad: disponibilidadDe_(f),
      idioma: f.idioma,
      especialidades: f.especialidades,
      coincidencias: coincidencias,
      interes: Object.keys(activas),
      puntos: puntos
    });
  });

  hits.sort(function (a, b) { return b.puntos - a.puntos; });

    // Si no hay resultados, decir qué perfiles sí están documentados.
  var alternativas = [];
  if (!hits.length) {
    COMPETENCIAS.forEach(function (c) {
      var n = FICHAS.filter(function (f) {
        return (f.especialidades || []).some(function (e) { return e.competencia === c.id; });
      }).length;
      if (n > 0) alternativas.push({ id: c.id, etiqueta: c.etiqueta, n: n });
    });
  }

return {
    consulta: consulta,
    alternativas: alternativas,
    hits: hits,
    total: hits.length,
    filtros: {
      pais: pais, idioma: idioma, fechas: fechas, presupuesto: presupuesto,
      encaje: encaje, tipo: tipo, incluirDesconocidos: incluir, tope: tope
    },
    tope: tope,
    competenciasActivas: Object.keys(activas),
    aviso: hits.length ? '' : 'Ninguna ficha documenta lo que buscas con estos filtros. Prueba un perfil con resultados o incluye datos desconocidos.'
  };
}

// ---------------------------------------------------------------------------
// 10. ESTADO VIGILADO PARA AVISOS DE CAMBIOS (solo datos locales)
// ---------------------------------------------------------------------------
function huella_(f) {
  var s = [
    f.sede.texto, f.edicion.estado, f.oferta.categoria,
    (f.enlaces || []).map(function (e) { return e.tipo + '=' + e.url; }).sort().join(','),
    f.coste.estado
  ].join('|');
  var h = 5381;
  for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(16);
}

function estadoVigilado(ids) {
  var mapa = {};
  FICHAS.forEach(function (f) { mapa[f.id] = f; });
  var out = {};
  (ids || []).forEach(function (id) {
    var f = mapa[id];
    if (!f) { out[id] = null; return; }
    out[id] = {
      id: id,
      titulo: f.nombre + (f.detalle ? ' · ' + f.detalle : ''),
      sede: f.sede.texto || '',
      edicion: f.edicion.estado,
      oferta: f.oferta.categoria,
      programa: (f.enlaces || []).filter(function (e) {
        return e.tipo === 'programa' || e.tipo === 'edicion' || e.tipo === 'inscripcion';
      }).map(function (e) { return e.url; }).sort(),
      coste: f.coste.estado,
      huella: huella_(f)
    };
  });
  return out;
}

// ---------------------------------------------------------------------------
// 4. WEB APP
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// 9. AVISOS EDITABLES, DISPONIBILIDAD Y ESTADO DE ENLACES
//    Todo se edita en Propiedades del script, sin tocar código.
// ---------------------------------------------------------------------------
var PROP_AVISOS = 'AVISOS_BANNER';
var PROP_ENLACES = 'ENLACES_ESTADO';
var PROP_CURSOR = 'ENLACES_CURSOR';
var PROP_DISP = 'DISPONIBILIDAD_OVERRIDE';

function props_() { return PropertiesService.getScriptProperties(); }

function leerJSON_(clave, defecto) {
  try {
    var v = props_().getProperty(clave);
    return v ? JSON.parse(v) : defecto;
  } catch (e) { return defecto; }
}

function escribirJSON_(clave, valor) {
  try { props_().setProperty(clave, JSON.stringify(valor)); return true; }
  catch (e) { return false; }
}

/** Avisos del banner. Editable con setAvisos([...]) o en Propiedades del script. */
function getAvisos_() {
  var a = leerJSON_(PROP_AVISOS, null);
  if (a && a.length) return a;
  // En la versión estática los avisos van en datos.js (build.mjs); en Apps Script
  // AVISOS no existe y esta rama no se ejecuta.
  if (typeof AVISOS !== 'undefined' && AVISOS && AVISOS.length) return AVISOS;
  return [];  // sin aviso por defecto; se fija con setAvisos([...])
}

/** Permite fijar o cambiar los avisos desde el editor, sin tocar el HTML. */
function setAvisos(lista) {
  escribirJSON_(PROP_AVISOS, lista || []);
  return getAvisos_();
}

/** Disponibilidad: se deriva de la oferta y admite corrección manual. */
function disponibilidadDe_(f) {
  var over = leerJSON_(PROP_DISP, {}) || {};
  if (over[f.id]) return { estado: over[f.id], origen: 'manual' };
  var c = f.oferta && f.oferta.categoria;
  if (c === 'oferta') return { estado: 'acepta', origen: 'fuente' };
  if (c === 'reciproco' || c === 'busca_anfitrion' || c === 'precedente') {
    return { estado: 'por_confirmar', origen: 'fuente' };
  }
  return { estado: 'sin_info', origen: 'sin datos' };
}

function setDisponibilidad(id, estado) {
  var over = leerJSON_(PROP_DISP, {}) || {};
  if (!estado) delete over[id]; else over[id] = estado;
  escribirJSON_(PROP_DISP, over);
  return disponibilidadDe_({ id: id, oferta: null });
}

/** Estado guardado de cada URL: ok / blocked / broken / sin_comprobar. */
function estadoEnlaces_() { return leerJSON_(PROP_ENLACES, {}) || {}; }

function estadoDeUrl_(url) {
  var m = estadoEnlaces_();
  return m[url] || { estado: 'sin_comprobar', codigo: 0, fecha_comprobacion: '', fecha_regeneracion: '' };
}

function urlsDeFicha_(f) {
  var out = [];
  (f.enlaces || []).forEach(function (e) { if (e && e.url) out.push(e.url); });
  return out;
}

/**
 * Comprueba enlaces en lotes con cursor. HEAD primero y GET como respaldo.
 * 2xx vivo · 3xx se sigue y se guarda la URL final · 404/410 muerto
 * 401/403/405/406/429/502 no concluyente (blocked), nunca "muerto".
 */
function comprobarEnlaces(limite) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(2000)) return { ok: false, motivo: 'Otra comprobación en curso' };
  try {
    var todas = [];
    var vistos = {};
    FICHAS.forEach(function (f) {
      urlsDeFicha_(f).forEach(function (u) { if (!vistos[u]) { vistos[u] = true; todas.push({ url: u, ficha: f.id, tipo: (f.tipo || '') }); } });
    });
    var estado = estadoEnlaces_();
    var cursor = Number(props_().getProperty(PROP_CURSOR) || 0) % Math.max(todas.length, 1);
    var lote = Math.min(Number(limite) || 40, todas.length);
    var hasta = Math.min(cursor + lote, todas.length);
    var procesados = 0;

    for (var i = cursor; i < hasta; i++) {
      var item = todas[i];
      var r = comprobarUnaUrl_(item.url);
      var prev = estado[item.url] || {};
      estado[item.url] = {
        url: item.url, tipo: item.tipo, ficha: item.ficha,
        estado: r.estado, codigo: r.codigo,
        url_final: r.urlFinal || item.url,
        fecha_comprobacion: new Date().toISOString(),
        fecha_regeneracion: r.estado === 'ok' ? (prev.fecha_regeneracion || '') : new Date().toISOString()
      };
      procesados++;
    }
    escribirJSON_(PROP_ENLACES, estado);
    props_().setProperty(PROP_CURSOR, String(hasta >= todas.length ? 0 : hasta));
    return { ok: true, procesados: procesados, total: todas.length, siguiente: hasta >= todas.length ? 0 : hasta };
  } finally {
    lock.releaseLock();
  }
}

function comprobarUnaUrl_(url) {
  var opciones = { muteHttpExceptions: true, followRedirects: true, validateHttpsCertificates: true };
  var codigo = 0, finalUrl = url, estado = 'sin_comprobar';
  try {
    var res = UrlFetchApp.fetch(url, Object.assign({ method: 'head' }, opciones));
    codigo = res.getResponseCode();
    if ([401, 403, 405, 406, 429, 500, 502, 503].indexOf(codigo) !== -1) {
      var res2 = UrlFetchApp.fetch(url, Object.assign({ method: 'get' }, opciones));
      codigo = res2.getResponseCode();
    }
    if (res.getHeaders && res.getHeaders()['Location']) finalUrl = res.getHeaders()['Location'];
  } catch (e) {
    return { estado: 'broken', codigo: 0 };
  }
  if (codigo >= 200 && codigo < 300) estado = 'ok';
  else if (codigo >= 300 && codigo < 400) estado = 'ok';
  else if (codigo === 404 || codigo === 410) estado = 'broken';
  else if ([401, 403, 405, 406, 429, 502, 503].indexOf(codigo) !== -1) estado = 'blocked';
  else if (codigo >= 500) estado = 'broken';
  else estado = 'blocked';
  return { estado: estado, codigo: codigo, urlFinal: finalUrl };
}

/** Instala la comprobación cada 6 horas. Ejecutar una vez desde el editor. */
function instalarTriggerEnlaces() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'comprobarEnlaces') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('comprobarEnlaces').timeBased().everyHours(6).create();
  return 'Trigger cada 6 h instalado';
}

function doGet() {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Buscador Erasmus+ FP')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function include(nombre) {
  return HtmlService.createHtmlOutputFromFile(nombre).getContent();
}

/** Metadatos para la cabecera. */
/**
 * Intermediarias del directorio que también ofrecen cursos. Se añaden al bloque
 * de organizadoras con su servicio marcado, para no dejarlas fuera de Cursos.
 */
function fuentesServicios_() {
  var salida = [];
  var yaEnFuentes = {};
  function dominio_(u) {
    var m = String(u || '').toLowerCase().match(/^https?:\/\/(?:www\.)?([^\/]+)/);
    return m ? m[1] : '';
  }
  FUENTES.forEach(function (f) {
    yaEnFuentes[normalizar(f.nombre)] = true;
    var d = dominio_(f.web) || dominio_(f.base);
    if (d) yaEnFuentes['d:' + d] = true;
  });
  ENTIDADES.forEach(function (e) {
    if (e.tipo !== 'intermediaria') return;
    var of = e.ofrece || '';
    if (of.indexOf('cursos') === -1) return;
    if (yaEnFuentes[normalizar(e.nombre)]) return;
    var de = dominio_(e.web);
    if (de && yaEnFuentes['d:' + de]) return;
    salida.push({
      id: 'ent-' + e.id,
      nombre: e.nombre,
      pais: e.pais || '',
      tipo: 'intermediaria',
      base: e.web || '',
      web: e.web || '',
      eps: [],
      html: '',
      ofrece: of
    });
  });
  return salida;
}
var FUENTES_SERVICIOS = fuentesServicios_();

// ---------------------------------------------------------------- TEMAS DE CURSO
// Temas que SÍ existen en los 164 cursos del listado (contados sobre la hoja).
var TEMAS_CURSO = [
  { id: 'idiomas', etiqueta: 'CLIL e idiomas', terminos: ['clil', 'english', 'language', 'idioma', 'lengua', 'bilingual'] },
  { id: 'ia', etiqueta: 'Inteligencia artificial', terminos: ['artificial intelligence', 'inteligencia artificial', ' ai ', 'chatgpt', 'machine learning', 'aprendizaje automatico'] },
  { id: 'metodologias', etiqueta: 'Metodologías activas', terminos: ['methodolog', 'metodolog', 'project based', 'pbl', 'flipped', 'gamif', 'active learning', 'innovativ'] },
  { id: 'inclusion', etiqueta: 'Inclusión y diversidad', terminos: ['inclus', 'divers', 'special needs', 'bullying', 'equity'] },
  { id: 'stem', etiqueta: 'STEM y fabricación', terminos: ['stem', 'steam', 'robot', '3d print', '3d printing', 'maker', 'engineer', 'manufactur', 'cnc'] },
  { id: 'digital', etiqueta: 'Digitalización y TIC', terminos: ['digital', ' ict', 'tecnolog', 'online', 'tablet'] },
  { id: 'sostenibilidad', etiqueta: 'Sostenibilidad', terminos: ['sustain', 'environment', 'green', 'clima', 'ecolog'] },
  ];

/** Semanas que declara la duración del curso ("2 semanas · 50 lecciones / 37,5 h"). */
function semanasDe_(texto) {
  var m = String(texto || '').match(/(\d+)\s*semana/i);
  return m ? Number(m[1]) : null;
}

function temaCurso_(id) {
  for (var i = 0; i < TEMAS_CURSO.length; i++) if (TEMAS_CURSO[i].id === id) return TEMAS_CURSO[i];
  return null;
}

/**
 * Busca en los cursos del listado (hoja del centro + Twin) por texto y por tema.
 * No consulta entidades ni catálogos externos: es búsqueda local e instantánea.
 */
function buscarCursos(consulta, filtros) {
  filtros = filtros || {};
  var q = normalizar(consulta || '');
  var palabras = q.split(/\s+/).filter(function (t) { return t.length > 1; });
  var temas = filtros.temas || [];
  var pais = filtros.pais || 'todos';
  var presupuesto = filtros.presupuesto || 'todos';
  var orden = filtros.orden || 'relevancia';
  var duracionFiltro = filtros.duracion || 'todas';
  var tope = Number(filtros.tope) || 0;
  var hits = [];

  HOJA.forEach(function (c) {
    if (pais !== 'todos' && c.p !== pais) return;

    var tituloNorm = normalizar(c.t || '');
    var texto = normalizar([c.t, c.o, c.p, c.c, c.d].join(' '));

    if (palabras.length) {
      var enTitulo = palabras.every(function (w) { return tituloNorm.indexOf(w) !== -1; });
      var enTodo = palabras.every(function (w) { return texto.indexOf(w) !== -1; });
      if (!enTitulo && !enTodo) return;
    }

    if (temas.length) {
      var cumple = temas.some(function (id) {
        var def = temaCurso_(id);
        if (!def) return false;
        return def.terminos.some(function (z) { return texto.indexOf(normalizar(z)) !== -1; });
      });
      if (!cumple) return;
    }

    var precio = parseFloat(String(c.pr || '').replace(/[^0-9.]/g, ''));
    if (presupuesto === 'hasta_tope' && !(precio && tope && precio <= tope)) return;
    if (presupuesto === 'sobre_tope' && !(precio && tope && precio > tope)) return;
    if (presupuesto === 'sin_precio' && c.pr) return;

    var semanas = semanasDe_(c.d);
    if (duracionFiltro === '1' && semanas !== 1) return;
    if (duracionFiltro === '2' && semanas !== 2) return;

    hits.push({
      titulo: c.t, organizadora: c.o, pais: c.p, ciudad: c.c || '',
      duracion: c.d || '', semanas: semanasDe_(c.d), precioNum: (parseFloat(String(c.pr || '').replace(/[^0-9.]/g, '')) || null), precio: c.pr || '', url: c.u || '',
      coincide: palabras.length && tituloNorm.indexOf(palabras[0]) !== -1 ? 'título' : (palabras.length ? 'contenido' : 'tema')
    });
  });

  function precioOrden(h) { return h.precioNum === null ? Infinity : h.precioNum; }
  hits.sort(function (a, b) {
    if (orden === 'precio_asc') return precioOrden(a) - precioOrden(b);
    if (orden === 'precio_desc') {
      var pa = a.precioNum === null ? -1 : a.precioNum, pb = b.precioNum === null ? -1 : b.precioNum;
      return pb - pa;
    }
    if (orden === 'duracion_asc') return (a.semanas || 99) - (b.semanas || 99);
    if (orden === 'duracion_desc') return (b.semanas || 0) - (a.semanas || 0);
    if (a.coincide !== b.coincide) return a.coincide === 'título' ? -1 : 1;
    return a.titulo.localeCompare(b.titulo);
  });

  return {
    consulta: consulta || '',
    hits: hits,
    total: hits.length,
    temas: temas,
    orden: orden,
    aviso: hits.length ? '' : 'Ningún curso del listado coincide. Prueba con otro tema o con el término en inglés.'
  };
}

function getMeta() {
  var tipos = [];
  for (var k in TIPOS) tipos.push({ id: k, etiqueta: TIPOS[k].etiqueta, corto: TIPOS[k].corto });
  var paises = {};
  ENTIDADES.forEach(function (e) { paises[e.pais] = true; });
  var paisesFichas = {};
  FICHAS.forEach(function (f) { paisesFichas[f.pais] = true; });
  // Reino Unido y Suiza son países asociados a Erasmus+ desde el 1 de enero de 2027:
  // aparecen en todos los filtros y desplegables aunque aún no haya fichas suyas.
  ['Reino Unido', 'Suiza'].forEach(function (p) { paises[p] = true; paisesFichas[p] = true; });
  return {
    tipos: tipos,
    paises: Object.keys(paises).sort(),
    paisesFichas: Object.keys(paisesFichas).sort(),
    entidades: ENTIDADES,
    fuentes: FUENTES.concat(FUENTES_SERVICIOS).map(function (f) {
      // Una organizadora imparte el curso por definicion; una intermediaria declara lo suyo.
      var of = f.ofrece || (f.tipo === 'organizadora' ? 'cursos' : '');
      return { id: f.id, nombre: f.nombre, pais: f.pais, tipo: f.tipo, web: f.web, ofrece: of };
    }),
    totalEntidades: ENTIDADES.length,
    totalDosieres: DOSIERES.length,
    hoja: HOJA,
    totalHoja: HOJA.length,
    portales: PORTALES,
    totalPortales: PORTALES.length,
    totalFuentes: FUENTES.concat(FUENTES_SERVICIOS).length,
    totalFichas: FICHAS.length,
    competencias: COMPETENCIAS,
    temasCurso: TEMAS_CURSO,
    ayuda: AYUDA_OFICIAL,
    avisos: getAvisos_(),
    version: '2026-12-06'
  };
}

/** Ficha sin el texto completo de origen y con fragmentos recortados. */
function fichaLigera_(f) {
  var c = {};
  for (var k in f) if (k !== 'campos') c[k] = f[k];
  if (c.especialidades) {
    c.especialidades = c.especialidades.map(function (e) {
      return {
        competencia: e.competencia, etiqueta: e.etiqueta, termino: e.termino,
        campo: e.campo, fragmento: String(e.fragmento || '').slice(0, 200)
      };
    });
  }
  if (c.oferta && c.oferta.evidencia) {
    c.oferta.evidencia = {
      campo: c.oferta.evidencia.campo,
      fragmento: String(c.oferta.evidencia.fragmento || '').slice(0, 220)
    };
  }
  c.disponibilidad = disponibilidadDe_(f);
  c.enlaces = (c.enlaces || []).map(function (e) {
    var est = estadoDeUrl_(e.url);
    return { tipo: e.tipo, url: e.url, etiqueta: e.etiqueta, estado: est.estado, codigo: est.codigo, fecha: est.fecha_comprobacion };
  });
  if (c.experiencia) c.experiencia.detalle = String(c.experiencia.detalle || '').slice(0, 240);
  if (c.sede) c.sede.detalle = String(c.sede.detalle || '').slice(0, 200);
  return c;
}

/** Página de fichas con filtros de país, tipo, origen y texto. */
/** Dominios de las entidades que ya están en el directorio. */
function dominiosDirectorio_() {
  var d = {};
  (typeof ENTIDADES !== 'undefined' ? ENTIDADES : []).forEach(function (e) {
    var x = String(e.web || '').replace(/^https?:\/\/(www\.)?/, '').split('/')[0].toLowerCase();
    if (x) d[x] = e.nombre;
  });
  return d;
}

/** Meses citados en la edición de una ficha. Sin fechas, devuelve lista vacía. */
function mesesDeEdicion_(ed) {
  var t = normalizar((ed && ed.detalle) || '');
  var nombres = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  var cortos = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  var meses = [];
  nombres.forEach(function (n, i) { if (t.indexOf(n) !== -1) meses.push(i + 1); });
  cortos.forEach(function (c, i) { if (new RegExp('\\b' + c + '\\b').test(t)) meses.push(i + 1); });
  return meses.filter(function (v, i, a) { return a.indexOf(v) === i; });
}

function getFichas(filtro) {
  filtro = filtro || {};
  var pais = String(filtro.pais || 'todos');
  var tipo = String(filtro.tipo || 'todos');
  var origen = String(filtro.origen || 'todos');
  var ofrece = String(filtro.ofrece || 'todos');
  var temporada = String(filtro.temporada || 'todos');
  var q = normalizar(filtro.q || '');
  var offset = Math.max(0, Number(filtro.offset) || 0);
  var limite = Math.min(60, Math.max(1, Number(filtro.limite) || 24));
  // Las fichas del directorio ya tienen su propia seccion: no se repiten aqui.
  var conDirectorio = !!filtro.incluirRepetidas || String(filtro.ofrece || 'todos') !== 'todos';
  var lista = FICHAS.filter(function (f) {
    if (!conDirectorio && f.origen === 'directorio') return false;
    if (pais !== 'todos' && f.pais !== pais) return false;
    if (tipo !== 'todos' && f.tipo !== tipo) return false;
    if (origen !== 'todos' && f.origen !== origen) return false;
    if (temporada !== 'todos') {
      var mes = mesesDeEdicion_(f.edicion);
      if (temporada === 'verano' && !mes.some(function (m) { return m >= 6 && m <= 8; })) return false;
      if (temporada === 'otono' && !mes.some(function (m) { return m >= 9 || m <= 2; })) return false;
      if (temporada === 'todo_ano' && !mes.length) return false;
    }
    if (ofrece === 'sin_datos') { if (f.ofrece) return false; }
    else if (ofrece !== 'todos') { if (String(f.ofrece || '').indexOf(ofrece) === -1) return false; }
    if (q) {
      var t = normalizar([f.nombre, f.detalle, f.pais, f.ciudad, f.tipo, f.oferta.motivo].join(' '));
      if (t.indexOf(q) === -1) return false;
    }
    return true;
  });
  var total = lista.length;
  return {
    fichas: lista.slice(offset, offset + limite).map(fichaLigera_),
    total: total, offset: offset, limite: limite,
    hayMas: offset + limite < total
  };
}

/** Fichas completas de una lista corta (máximo 8 para no inflar la respuesta). */
function getFichasPorIds(ids) {
  var mapa = {};
  FICHAS.forEach(function (f) { mapa[f.id] = f; });
  return (ids || []).slice(0, 8).map(function (id) {
    return mapa[id] ? fichaLigera_(mapa[id]) : null;
  }).filter(Boolean);
}

/** Quita acentos y etiquetas. */
function limpiar(s) {
  return String(s || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#8211;/g, '-').replace(/&#8212;/g, '-')
    .replace(/&#8216;|&#8217;/g, "'").replace(/&#8220;|&#8221;/g, '"')
    .replace(/&#038;|&amp;/g, '&').replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"').replace(/&#039;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizar(s) {
  return limpiar(s).toLowerCase()
    .normalize ? limpiar(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
               : limpiar(s).toLowerCase();
}

/**
 * Búsqueda en vivo.
 * Fase 1: API JSON de WordPress (rápida y fiable).
 * Fase 2: lectura de la página de resultados HTML para las fuentes que no exponen API.
 * Devuelve { query, results[], fuentes[], cuando }
 */
function buscar(consulta, tipo, modo, pais) {
  modo = ['cursos', 'acogida'].indexOf(modo) >= 0 ? modo : 'todos';
  pais = String(pais || '').slice(0, 60);
  function encajaPais(valor) {
    return !pais || normalizar(valor).indexOf(normalizar(pais)) !== -1;
  }
  function consultar_(peticiones) {
    try {
      var respuestas = UrlFetchApp.fetchAll(peticiones);
      if (respuestas.some(function (r) { return !r || r.getResponseCode() === 429 || r.getResponseCode() >= 500; })) consultaParcial = true;
      return respuestas;
    }
    catch (e) { consultaParcial = true; return []; }
  }
  var consultaParcial = false;
  consulta = String(consulta || '').trim().slice(0, 120);
  if (consulta.length < 2) {
    return { query: consulta, results: [], fuentes: estadosVacios(), cuando: new Date().toISOString(), aviso: 'Escribe al menos dos caracteres.' };
  }

  var cache = CacheService.getScriptCache();
  var clave = 'b3:' + modo + ':' + (tipo || 'todos') + ':' + pais + ':' + consulta.toLowerCase();
  var guardado = cache.get(clave);
  if (guardado) { try { return JSON.parse(guardado); } catch (err) {} }

  var terminos = normalizar(consulta).split(/\s+/).filter(function (t) { return t.length > 1; });
  if (!terminos.length) terminos = [normalizar(consulta)];

  var activas = modo === 'acogida' ? [] : FUENTES.filter(function (f) { return !tipo || tipo === 'todos' || f.tipo === tipo; });

  // ---- Fase 0a: cursos de la hoja del centro (búsqueda local, sin red) ----
  var deLaHoja = [];
  if (modo !== 'acogida' && (!tipo || tipo === 'todos' || tipo === 'organizadora')) {
    HOJA.forEach(function (c) {
      if (!encajaPais(c.p)) return;
      var texto = normalizar([c.t, c.o, c.p, c.c].join(' '));
      var aciertos = 0;
      terminos.forEach(function (t) { if (texto.indexOf(t) !== -1) aciertos++; });
      if (!aciertos) return;
      var tn = normalizar(c.t);
      var pt = aciertos * 14 + (tn.indexOf(terminos[0]) === 0 ? 8 : 0) + (tn.indexOf(terminos[0]) !== -1 ? 3 : 0);
      deLaHoja.push({
        titulo: c.t, url: c.u || '', fuente: c.o, pais: c.p, ciudad: c.c,
        tipo: 'organizadora', via: 'hoja', puntos: pt
      });
    });
    deLaHoja.sort(function (a, b) { return b.puntos - a.puntos; });
    deLaHoja = deLaHoja.slice(0, 40);
  }

  // ---- Fase 0b: fichas verificadas de los dosieres por país (local, sin red) ----
  var deDosier = [];
  if (modo !== 'cursos') DOSIERES.forEach(function (d) {
    if (!encajaPais(d.p)) return;
    if (tipo && tipo !== 'todos' && d.t !== tipo) return;
    var texto = normalizar([d.n, d.d, d.o, d.p].join(' '));
    var aciertos = 0;
    terminos.forEach(function (t) { if (texto.indexOf(t) !== -1) aciertos++; });
    if (!aciertos) return;
    var nn = normalizar(d.n);
    deDosier.push({
      titulo: d.n + (d.d ? ' · ' + d.d : ''),
      url: d.w || '',
      fuente: d.n,
      pais: d.p,
      ciudad: '',
      tipo: d.t,
      via: 'dosier',
      emails: d.e || [], detalle: [d.o, d.m].filter(Boolean).join(' · '),
      puntos: aciertos * 16 + (nn.indexOf(terminos[0]) === 0 ? 10 : 0) + (nn.indexOf(terminos[0]) !== -1 ? 4 : 0)
    });
  });
  deDosier.sort(function (a, b) { return b.puntos - a.puntos; });
  deDosier = deDosier.slice(0, 40);

  // ---- Fase 0: el propio directorio de entidades de acogida ----
  var delDirectorio = [];
  if (modo !== 'cursos') ENTIDADES.forEach(function (e) {
    if (!encajaPais(e.pais)) return;
    if (tipo && tipo !== 'todos' && e.tipo !== tipo) return;
    var texto = normalizar([e.nombre, e.pais, e.ciudad, e.perfiles, e.nota].join(' '));
    var aciertos = 0;
    terminos.forEach(function (t) { if (texto.indexOf(t) !== -1) aciertos++; });
    if (!aciertos) return;
    delDirectorio.push({
      titulo: e.nombre, url: e.web || e.url || '', fuente: e.nombre, pais: e.pais, ciudad: e.ciudad, tipo: e.tipo, emails: e.emails || [], detalle: e.perfiles || e.nota || '',
      via: 'directorio', puntos: aciertos * 12
    });
  });


  // ---- Fase 1: API en paralelo ----
  var pet = [], mapa = [];
  activas.forEach(function (f) {
    f.eps.forEach(function (ep) {
      pet.push({
        url: f.base + '/wp-json/wp/v2/' + ep + '?search=' + encodeURIComponent(consulta) + '&per_page=20&_fields=title,link,type',
        muteHttpExceptions: true, followRedirects: true,
        headers: { 'User-Agent': 'Mozilla/5.0 (ErasmusFP finder)' }
      });
      mapa.push(f);
    });
  });

  var resultados = [];
  deLaHoja.forEach(function (d) { resultados.push(d); });
  deDosier.forEach(function (d) { resultados.push(d); });
  delDirectorio.forEach(function (d) { resultados.push(d); });
  var cuenta = {};
  activas.forEach(function (f) { cuenta[f.id] = 0; });

  if (pet.length) {
    var respuestas = consultar_(pet);
    respuestas.forEach(function (res, i) {
      var f = mapa[i];
      if (!res || res.getResponseCode() !== 200) return;
      var datos;
      try { datos = JSON.parse(res.getContentText()); } catch (err) { return; }
      if (!Array.isArray(datos)) return;
      datos.forEach(function (d) {
        var titulo = limpiar(d.title && (d.title.rendered || d.title));
        if (!titulo || titulo.length < 4) return;
        if (GENERICO.test(titulo)) return;
        var texto = normalizar(titulo);
        var aciertos = 0;
        terminos.forEach(function (t) { if (texto.indexOf(t) !== -1) aciertos++; });
        if (!aciertos) return;
        resultados.push({
          titulo: titulo, url: d.link, fuente: f.nombre, pais: f.pais, tipo: f.tipo,
          via: 'catálogo', puntos: aciertos * 10 + (texto.indexOf(terminos[0]) === 0 ? 5 : 0)
        });
        cuenta[f.id]++;
      });
    });
  }

  // ---- Fase 1b: catálogo completo de las que ignoran el parámetro search ----
  var sinHits = activas.filter(function (f) { return cuenta[f.id] === 0 && f.eps.length; });
  if (sinHits.length) {
    var petB = sinHits.map(function (f) {
      return { url: f.base + '/wp-json/wp/v2/' + f.eps[0] + '?per_page=100&_fields=title,link',
               muteHttpExceptions: true, followRedirects: true,
               headers: { 'User-Agent': 'Mozilla/5.0 (ErasmusFP finder)' } };
    });
    var resB = consultar_(petB);
    resB.forEach(function (res, i) {
      var f = sinHits[i];
      if (!res || res.getResponseCode() !== 200) return;
      var datos;
      try { datos = JSON.parse(res.getContentText()); } catch (err) { return; }
      if (!Array.isArray(datos)) return;
      datos.forEach(function (d) {
        var titulo = limpiar(d.title && (d.title.rendered || d.title));
        if (!titulo || titulo.length < 5 || GENERICO.test(titulo)) return;
        var texto = normalizar(titulo);
        var aciertos = 0;
        terminos.forEach(function (t) { if (texto.indexOf(t) !== -1) aciertos++; });
        if (!aciertos) return;
        resultados.push({
          titulo: titulo, url: d.link, fuente: f.nombre, pais: f.pais, tipo: f.tipo,
          via: 'catálogo completo', puntos: aciertos * 9 + (texto.indexOf(terminos[0]) === 0 ? 5 : 0)
        });
        cuenta[f.id]++;
      });
    });
  }

// ---- Fase 1c: catálogo publicado entero en una página (sin API ni parámetro search) ----
  var sinCat = activas.filter(function (f) { return cuenta[f.id] === 0 && f.cat; });
  if (sinCat.length) {
    var petC = sinCat.map(function (f) {
      return { url: f.cat, muteHttpExceptions: true, followRedirects: true,
               headers: { 'User-Agent': 'Mozilla/5.0 (ErasmusFP finder)' } };
    });
    var resC = consultar_(petC);
    resC.forEach(function (res, i) {
      var f = sinCat[i];
      if (!res || res.getResponseCode() !== 200) return;
      var enlaces = extraerEnlaces_(res.getContentText(), f.base, terminos);
      enlaces.forEach(function (e) {
        resultados.push({
          titulo: e.titulo, url: e.url, fuente: f.nombre, pais: f.pais, tipo: f.tipo,
          via: 'catálogo completo', puntos: e.puntos * 0.9 + 2
        });
        cuenta[f.id]++;
      });
    });
  }

  // ---- Fase 2: HTML para las que no han devuelto nada ----
  var sinApi = activas.filter(function (f) { return cuenta[f.id] === 0 && f.html; });
  if (sinApi.length) {
    var pet2 = sinApi.map(function (f) {
      return { url: f.html + encodeURIComponent(consulta), muteHttpExceptions: true, followRedirects: true,
               headers: { 'User-Agent': 'Mozilla/5.0 (ErasmusFP finder)' } };
    });
    var res2 = consultar_(pet2);
    res2.forEach(function (res, i) {
      var f = sinApi[i];
      if (!res || res.getResponseCode() !== 200) return;
      var origenHtml = String(f.html).replace(/\?.*$/, '').replace(/\/$/, '');
      var enlaces = extraerEnlaces_(res.getContentText(), origenHtml, terminos);
      enlaces.forEach(function (e) {
        resultados.push({
          titulo: e.titulo, url: e.url, fuente: f.nombre, pais: f.pais, tipo: f.tipo,
          via: 'web', puntos: e.puntos
        });
        cuenta[f.id]++;
      });
    });
  }

  // ---- Limpieza ----
  var vistos = Object.create(null);
  resultados = resultados.filter(function (r) { return encajaPais(r.pais); })
    .sort(function (a, b) { return b.puntos - a.puntos; })
    .filter(function (r) {
      var acogida = r.via === 'dosier' || r.via === 'directorio';
      var titulo = normalizar(r.titulo);
      var url = String(r.url || '').replace(/\/$/, '').replace(/^http:/, 'https:');
      var k = acogida ? 'a:' + titulo + ':' + normalizar(r.pais) :
        'c:' + (url || titulo + ':' + normalizar(r.fuente)) + ':' + normalizar(r.pais);
      if (vistos[k]) return false;
      vistos[k] = true;
      return true;
    }).slice(0, 90);

  var estados = activas.map(function (f) {
    return { id: f.id, nombre: f.nombre, pais: f.pais, tipo: f.tipo, n: cuenta[f.id] };
  });
  // Las excluidas por el filtro también aparecen, a cero
  FUENTES.forEach(function (f) {
    if (activas.indexOf(f) === -1) estados.push({ id: f.id, nombre: f.nombre, pais: f.pais, tipo: f.tipo, n: 0, excluida: true });
  });

  var salida = { query: consulta, results: resultados, fuentes: estados, parcial: consultaParcial, cuando: new Date().toISOString() };
  try { if (!consultaParcial) cache.put(clave, JSON.stringify(salida), 600); } catch (err) {}
  return salida;
}

/**
 * Extrae resultados de una página de búsqueda HTML.
 * Trabaja sobre los enlaces: usa el texto del enlace como título y, si es
 * demasiado largo (tarjetas que envuelven toda la ficha), el slug de la URL.
 */
function extraerEnlaces_(html, base, terminos) {
  var host = String(base).replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
  var salida = [], vistos = {};
  var re = /<a\b[^>]*href=["']([^"']+)["'][^>]*>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    if (salida.length >= 16) break;
    var href = m[1];
    if (!href || href.charAt(0) === '#' || /^(mailto|tel|javascript):/i.test(href)) continue;

    var url = href.indexOf('http') === 0 ? href
            : (href.indexOf('/') === 0 ? base.replace(/\/$/, '') + href : base.replace(/\/$/, '') + '/' + href);
    var u = url.replace(/^https?:\/\//, '').replace(/^www\./, '');
    if (u.indexOf(host) !== 0) continue;
    if (/\/(category|tag|author|feed|wp-json|wp-content|wp-login|search|page)\//i.test(u)) continue;

    var soloRuta = u.split('?')[0].replace(/&#0?38;[\s\S]*$/, '');
    var ruta = soloRuta.slice(host.length).replace(/^\/|\/$/g, '');
    if (!ruta) continue;

    // Título: primero el texto del propio enlace (marcado <h3><a>texto</a></h3>),
    // después el encabezado que sigue (marcado <a><header><h2>texto</h2></header>).
    var bloque = html.slice(re.lastIndex, re.lastIndex + 700);
    var textoEnlace = limpiar(bloque.split('</a>')[0].replace(/<[^>]+>/g, ' '));
    var titulo = '';
    if (textoEnlace.length >= 10 && textoEnlace.length <= 110 && !GENERICO.test(textoEnlace)) {
      titulo = textoEnlace;
    } else {
      var h = bloque.match(/<h[1-4][^>]*>([\s\S]{0,220}?)<\/h[1-4]>/i);
      if (h) {
        var th = limpiar(h[1].replace(/<[^>]+>/g, ' '));
        if (th.length >= 8 && !GENERICO.test(th)) titulo = th;
      }
    }
    if (titulo.length > 110) titulo = titulo.slice(0, 110);

    var ultimo = ruta.split('/').filter(function (x) { return x; }).pop() || '';
    var slug = limpiar(ultimo.replace(/-/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); }));

    var usar = (titulo && titulo.length >= 10 && !GENERICO.test(titulo)) ? titulo : '';
    if (!usar) {
      if (!slug || slug.length < 8 || GENERICO.test(slug)) continue;
      usar = slug;
    }

    var tn = normalizar(usar), sn = normalizar(slug), aciertos = 0;
    terminos.forEach(function (x) { if (tn.indexOf(x) !== -1 || sn.indexOf(x) !== -1) aciertos++; });
    if (!aciertos) continue;

    var k = url.split('?')[0].replace(/\/$/, '').toLowerCase();
    if (vistos[k]) continue;
    vistos[k] = true;

    salida.push({
      titulo: usar, url: url.split('?')[0],
      puntos: aciertos * 10 + (tn.indexOf(terminos[0]) === 0 ? 6 : 0) + (sn.indexOf(terminos[0]) !== -1 ? 3 : 0)
    });
  }
  return salida.sort(function (a, b) { return b.puntos - a.puntos; });
}

function estadosVacios() {
  return FUENTES.map(function (f) {
    return { id: f.id, nombre: f.nombre, pais: f.pais, tipo: f.tipo, n: 0 };
  });
}


// ---------------------------------------------------------------------------
// F15 · ALERTAS DE BÚSQUEDA GUARDADA (aviso por correo al aparecer novedades)
// ---------------------------------------------------------------------------
var PROP_ALERTAS = 'alertas_busqueda';

function alertas_() {
  return leerJSON_(PROP_ALERTAS, []) || [];
}

function guardarAlertas_(lista) {
  escribirJSON_(PROP_ALERTAS, lista || []);
  return lista;
}

/** Claves estables de lo que hoy coincide con una alerta. */
function clavesAlerta_(modalidad, tema, pais) {
  var out = [];
  if (modalidad === 'curso' || modalidad === 'todos') {
    var rc = buscarCursos('', {
      temas: tema && tema !== 'todos' ? [tema] : [],
      pais: pais || 'todos'
    });
    (rc.hits || []).forEach(function (h) {
      out.push('c:' + normalizar(h.titulo) + '|' + normalizar(h.organizadora) + '|' + normalizar(h.ciudad || ''));
    });
  }
  if (modalidad === 'shadowing' || modalidad === 'todos') {
    var rf = buscarPorCompetencias('', {
      competencias: tema && tema !== 'todos' ? [tema] : [],
      pais: pais || 'todos',
      incluirDesconocidos: true
    });
    (rf.hits || []).forEach(function (h) { if (h.id) out.push(h.id); });
  }
  return out;
}

function getAlertas() {
  return alertas_();
}

/** Guarda una búsqueda y toma una foto de lo que hay ahora como línea base. */
function guardarAlertaBusqueda(a) {
  a = a || {};
  var email = String(a.email || '').trim();
  if (!email || email.indexOf('@') < 1) throw new Error('Hace falta un correo electrónico válido.');
  var lista = alertas_();
  var alerta = {
    id: 'al_' + Date.now(),
    modalidad: a.modalidad || 'todos',
    tema: a.tema || 'todos',
    pais: a.pais || 'todos',
    email: email,
    creada: new Date().toISOString(),
    vistos: clavesAlerta_(a.modalidad, a.tema, a.pais)
  };
  lista.push(alerta);
  guardarAlertas_(lista);
  return alerta;
}

function borrarAlertaBusqueda(id) {
  guardarAlertas_(alertas_().filter(function (a) { return a.id !== id; }));
  return true;
}

/** Nº de coincidencias actuales de una búsqueda, sin guardar nada. */
function contarAlerta(modalidad, tema, pais) {
  return clavesAlerta_(modalidad, tema, pais).length;
}

/** Ejecuta el aviso: envía correo solo si hay claves nuevas desde la última vez. */
function enviarAlertasDiarias() {
  var lista = alertas_();
  var enviados = 0;
  lista.forEach(function (a) {
    var ahora = clavesAlerta_(a.modalidad, a.tema, a.pais);
    var previos = a.vistos || [];
    var nuevas = ahora.filter(function (k) { return previos.indexOf(k) === -1; });
    if (nuevas.length && a.email) {
      var cuerpo = '<p>Tu búsqueda guardada en el Buscador Erasmus+ FP tiene <b>' +
        nuevas.length + '</b> coincidencias nuevas.</p>' +
        '<p>Modalidad: <b>' + a.modalidad + '</b> · Tema: <b>' + a.tema + '</b> · País: <b>' + a.pais + '</b></p>' +
        '<ul>' + nuevas.slice(0, 30).map(function (k) { return '<li>' + k.replace(/^c:/, '') + '</li>'; }).join('') + '</ul>' +
        '<p>Una ficha no es una plaza: confirma fechas, tarifa y acogida por escrito.</p>';
      try {
        MailApp.sendEmail({
          to: a.email,
          subject: 'Buscador Erasmus+ FP · ' + nuevas.length + ' novedades en tu búsqueda',
          htmlBody: cuerpo
        });
        enviados++;
      } catch (err) {}
    }
    a.vistos = ahora;
    a.ultima = new Date().toISOString();
  });
  guardarAlertas_(lista);
  return { enviados: enviados, alertas: lista.length };
}

/** Crea (o recrea) el disparador diario de las 8:00. */
function instalarTriggerAlertas() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'enviarAlertasDiarias') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('enviarAlertasDiarias').timeBased().everyDays(1).atHour(8).create();
  return 'Disparador diario creado a las 8:00. Autoriza el envío de correo la primera vez.';
}
