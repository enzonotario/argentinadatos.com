// Explicit crosswalk from DINE district + section ids to the INDEC department
// ids published by /v1/geo/departamentos.
export const SECCIONES_A_DEPARTAMENTOS = {
  1: {
    1: '02007', // Comuna 1
    2: '02014', // Comuna 2
    3: '02021', // Comuna 3
    4: '02028', // Comuna 4
    5: '02035', // Comuna 5
    6: '02042', // Comuna 6
    7: '02049', // Comuna 7
    8: '02056', // Comuna 8
    9: '02063', // Comuna 9
    10: '02070', // Comuna 10
    11: '02077', // Comuna 11
    12: '02084', // Comuna 12
    13: '02091', // Comuna 13
    14: '02098', // Comuna 14
    15: '02105', // Comuna 15
  },
  2: {
    1: '06007', // Adolfo Alsina
    2: '06021', // Alberti
    3: '06028', // Almirante Brown
    4: '06035', // Avellaneda
    5: '06042', // Ayacucho
    6: '06049', // Azul
    7: '06056', // Bahía Blanca
    8: '06063', // Balcarce
    9: '06070', // Baradero
    10: '06077', // Arrecifes
    11: '06091', // Berazategui
    12: '06098', // Berisso
    13: '06105', // Bolívar
    14: '06112', // Bragado
    15: '06119', // Brandsen
    16: '06126', // Campana
    17: '06134', // Cañuelas
    18: '06140', // Capitán Sarmiento
    19: '06147', // Carlos Casares
    20: '06154', // Carlos Tejedor
    21: '06161', // Carmen de Areco
    22: '06602', // Patagones
    23: '06168', // Castelli
    24: '06175', // Colón
    25: '06189', // Coronel Dorrego
    26: '06196', // Coronel Pringles
    27: '06182', // Coronel de Marina Leonardo Rosales
    28: '06203', // Coronel Suárez
    29: '06210', // Chacabuco
    30: '06218', // Chascomús
    31: '06224', // Chivilcoy
    32: '06231', // Daireaux
    33: '06238', // Dolores
    34: '06245', // Ensenada
    35: '06252', // Escobar
    36: '06260', // Esteban Echeverría
    37: '06266', // Exaltación de la Cruz
    38: '06274', // Florencio Varela
    39: '06280', // General Alvarado
    40: '06287', // General Alvear
    41: '06294', // General Arenales
    42: '06301', // General Belgrano
    43: '06308', // General Guido
    44: '06322', // General La Madrid
    45: '06329', // General Las Heras
    46: '06336', // General Lavalle
    47: '06315', // General Juan Madariaga
    48: '06343', // General Paz
    49: '06351', // General Pinto
    50: '06357', // General Pueyrredón
    51: '06364', // General Rodríguez
    52: '06371', // General San Martín
    53: '06760', // San Miguel
    54: '06385', // General Viamonte
    55: '06392', // General Villegas
    56: '06014', // Adolfo Gonzales Chaves
    57: '06399', // Guaminí
    58: '06406', // Hipólito Yrigoyen
    59: '06084', // Benito Juárez
    60: '06413', // Junín
    61: '06427', // La Matanza
    62: '06434', // Lanús
    63: '06441', // La Plata
    64: '06448', // Laprida
    65: '06455', // Las Flores
    66: '06462', // Leandro N. Alem
    67: '06469', // Lincoln
    68: '06476', // Lobería
    69: '06483', // Lobos
    70: '06490', // Lomas de Zamora
    71: '06497', // Luján
    72: '06505', // Magdalena
    73: '06511', // Maipú
    74: '06518', // Mar Chiquita
    75: '06525', // Marcos Paz
    76: '06532', // Mercedes
    77: '06539', // Merlo
    78: '06547', // Monte
    79: '06560', // Moreno
    80: '06568', // Morón
    81: '06574', // Navarro
    82: '06581', // Necochea
    83: '06588', // 9 de Julio
    84: '06595', // Olavarría
    85: '06609', // Pehuajó
    86: '06616', // Pellegrini
    87: '06623', // Pergamino
    88: '06630', // Pila
    89: '06638', // Pilar
    90: '06644', // Pinamar
    91: '06651', // Puán
    92: '06658', // Quilmes
    93: '06665', // Ramallo
    94: '06672', // Rauch
    95: '06679', // Rivadavia
    96: '06686', // Rojas
    97: '06693', // Roque Pérez
    98: '06700', // Saavedra
    99: '06707', // Saladillo
    100: '06721', // Salliqueló
    101: '06714', // Salto
    102: '06728', // San Andrés de Giles
    103: '06735', // San Antonio de Areco
    104: '06742', // San Cayetano
    105: '06749', // San Fernando
    106: '06756', // San Isidro
    107: '06763', // San Nicolás
    108: '06770', // San Pedro
    109: '06778', // San Vicente
    110: '06784', // Suipacha
    111: '06791', // Tandil
    112: '06798', // Tapalqué
    113: '06805', // Tigre
    114: '06819', // Tornquist
    115: '06826', // Trenque Lauquen
    116: '06812', // Tordillo
    117: '06833', // Tres Arroyos
    118: '06840', // Tres de Febrero
    119: '06420', // La Costa
    120: '06553', // Monte Hermoso
    121: '06854', // 25 de Mayo
    122: '06861', // Vicente López
    123: '06868', // Villa Gesell
    124: '06875', // Villarino
    125: '06882', // Zárate
    126: '06847', // Tres Lomas
    127: '06277', // Florentino Ameghino
    128: '06648', // Presidente Perón
    129: '06412', // José C. Paz
    130: '06515', // Malvinas Argentinas
    131: '06655', // Punta Indio
    132: '06270', // Ezeiza
    133: '06410', // Ituzaingó
    134: '06408', // Hurlingham
    135: '06466', // Lezama
  },
  3: {
    1: '10049', // Capital
    2: '10042', // Capayán
    3: '10070', // La Paz
    4: '10014', // Ancasti
    5: '10056', // El Alto
    6: '10098', // Santa Rosa
    7: '10077', // Paclín
    8: '10112', // Valle Viejo
    9: '10063', // Fray Mamerto Esquiú
    10: '10007', // Ambato
    11: '10084', // Pomán
    12: '10021', // Andalgalá
    13: '10035', // Belén
    14: '10028', // Antofagasta de la Sierra
    15: '10105', // Tinogasta
    16: '10091', // Santa María
  },
  4: {
    1: '14014', // Capital
    2: '14007', // Calamuchita
    3: '14021', // Colón
    4: '14028', // Cruz del Eje
    5: '14035', // General Roca
    6: '14042', // General San Martín
    7: '14049', // Ischilín
    8: '14056', // Juárez Celman
    9: '14063', // Marcos Juárez
    10: '14070', // Minas
    11: '14077', // Pocho
    12: '14091', // Punilla
    13: '14098', // Río Cuarto
    14: '14105', // Río Primero
    15: '14112', // Río Seco
    16: '14119', // Río Segundo
    17: '14084', // Presidente Roque Sáenz Peña
    18: '14126', // San Alberto
    19: '14133', // San Javier
    20: '14140', // San Justo
    21: '14147', // Santa María
    22: '14154', // Sobremonte
    23: '14161', // Tercero Arriba
    24: '14168', // Totoral
    25: '14175', // Tulumba
    26: '14182', // Unión
  },
  5: {
    1: '18021', // Capital
    2: '18070', // Goya
    3: '18035', // Curuzú Cuatiá
    4: '18105', // Mercedes
    5: '18049', // Esquina
    6: '18091', // Lavalle
    7: '18168', // Santo Tomé
    8: '18119', // Paso de los Libres
    9: '18112', // Monte Caseros
    10: '18140', // San Luis del Palmar
    11: '18007', // Bella Vista
    12: '18042', // Empedrado
    13: '18161', // San Roque
    14: '18063', // General Paz
    15: '18126', // Saladas
    16: '18147', // San Martín
    17: '18028', // Concepción
    18: '18098', // Mburucuyá
    19: '18084', // Ituzaingó
    20: '18175', // Sauce
    21: '18133', // San Cosme
    22: '18056', // General Alvear
    23: '18154', // San Miguel
    24: '18077', // Itatí
    25: '18014', // Berón de Astrada
  },
  6: {
    1: '22140', // San Fernando
    2: '22126', // 1° de Mayo
    3: '22077', // Libertad
    4: '22056', // General Donovan
    5: '22154', // Sargento Cabral
    6: '22119', // Presidencia de la Plaza
    7: '22014', // Bermejo
    8: '22084', // Libertador General San Martín
    9: '22161', // Tapenagá
    10: '22147', // San Lorenzo
    11: '22098', // Mayor Luis J. Fontana
    12: '22112', // O'Higgins
    13: '22021', // Comandante Fernández
    14: '22133', // Quitilipi
    15: '22168', // 25 de Mayo
    16: '22091', // Maipú
    17: '22070', // Independencia
    18: '22049', // General Belgrano
    19: '22105', // 9 de Julio
    20: '22028', // Chacabuco
    21: '22036', // 12 de Octubre
    22: '22039', // 2 de Abril
    23: '22043', // Fray Justo Santa María de Oro
    24: '22007', // Almirante Brown
    25: '22063', // General Güemes
  },
  7: {
    1: '26077', // Rawson
    2: '26007', // Biedma
    3: '26105', // Telsen
    4: '26049', // Gastre
    5: '26014', // Cushamen
    6: '26035', // Futaleufú
    7: '26056', // Languiñeo
    8: '26098', // Tehuelches
    9: '26070', // Paso de Indios
    10: '26063', // Mártires
    11: '26028', // Florentino Ameghino
    12: '26042', // Gaiman
    13: '26084', // Río Senguer
    14: '26091', // Sarmiento
    15: '26021', // Escalante
  },
  8: {
    1: '30084', // Paraná
    2: '30084', // Paraná
    3: '30070', // La Paz
    4: '30021', // Diamante
    5: '30105', // Victoria
    6: '30077', // Nogoyá
    7: '30049', // Gualeguay
    8: '30091', // Tala
    9: '30098', // Uruguay
    10: '30056', // Gualeguaychú
    11: '30063', // Islas del Ibicuy
    12: '30113', // Villaguay
    13: '30015', // Concordia
    14: '30035', // Federal
    15: '30008', // Colón
    16: '30042', // Feliciano
    17: '30028', // Federación
    18: '30088', // San Salvador
  },
  9: {
    1: '34014', // Formosa
    2: '34021', // Laishi
    3: '34049', // Pilcomayo
    4: '34056', // Pirané
    5: '34042', // Pilagás
    6: '34035', // Patiño
    7: '34007', // Bermejo
    8: '34028', // Matacos
    9: '34063', // Ramón Lista
  },
  10: {
    1: '38021', // Dr. Manuel Belgrano
    2: '38042', // Palpalá
    3: '38056', // San Antonio
    4: '38014', // El Carmen
    5: '38063', // San Pedro
    6: '38070', // Santa Bárbara
    7: '38035', // Ledesma
    8: '38105', // Valle Grande
    9: '38098', // Tumbaya
    10: '38094', // Tilcara
    11: '38028', // Humahuaca
    12: '38007', // Cochinoca
    13: '38049', // Rinconada
    14: '38077', // Santa Catalina
    15: '38112', // Yavi
    16: '38084', // Susques
  },
  11: {
    1: '42007', // Atreucó
    2: '42021', // Capital
    3: '42014', // Caleu Caleu
    4: '42028', // Catriló
    5: '42049', // Chalileo
    6: '42056', // Chapaleufú
    7: '42063', // Chical Co
    8: '42035', // Conhelo
    9: '42042', // Curacó
    10: '42070', // Guatraché
    11: '42077', // Hucal
    12: '42098', // Loventué
    13: '42084', // Lihuel Calel
    14: '42091', // Limay Mahuida
    15: '42105', // Maracó
    16: '42112', // Puelén
    17: '42119', // Quemú Quemú
    18: '42126', // Rancul
    19: '42133', // Realicó
    20: '42140', // Toay
    21: '42147', // Trenel
    22: '42154', // Utracán
  },
  12: {
    1: '46014', // Capital
    2: '46126', // Sanagasta
    3: '46021', // Castro Barros
    4: '46007', // Arauco
    5: '46119', // San Blas de Los Sauces
    6: '46042', // Chilecito
    7: '46049', // Famatina
    8: '46028', // General Felipe Varela
    9: '46077', // General Lamadrid
    10: '46098', // Vinchina
    11: '46105', // Independencia
    12: '46035', // Chamical
    13: '46056', // Ángel Vicente Peñaloza
    14: '46063', // General Belgrano
    15: '46070', // General Juan Facundo Quiroga
    16: '46084', // General Ortiz de Ocampo
    17: '46112', // Rosario Vera Peñaloza
    18: '46091', // General San Martín
  },
  13: {
    1: '50007', // Capital
    2: '50021', // Godoy Cruz
    3: '50028', // Guaymallén
    4: '50049', // Las Heras
    5: '50056', // Lavalle
    6: '50070', // Maipú
    7: '50063', // Luján de Cuyo
    8: '50126', // Tupungato
    9: '50098', // San Martín
    10: '50035', // Junín
    11: '50084', // Rivadavia
    12: '50119', // Tunuyán
    13: '50091', // San Carlos
    14: '50112', // Santa Rosa
    15: '50042', // La Paz
    16: '50105', // San Rafael
    17: '50077', // Malargüe
    18: '50014', // General Alvear
  },
  14: {
    1: '54028', // Capital
    2: '54007', // Apóstoles
    3: '54021', // Candelaria
    4: '54070', // Leandro N. Alem
    5: '54035', // Concepción
    6: '54105', // San Javier
    7: '54098', // San Ignacio
    8: '54091', // Oberá
    9: '54077', // Libertador General San Martín
    10: '54014', // Cainguás
    11: '54119', // 25 de Mayo
    12: '54084', // Montecarlo
    13: '54056', // Guaraní
    14: '54042', // Eldorado
    15: '54112', // San Pedro
    16: '54063', // Iguazú
    17: '54049', // General Manuel Belgrano
  },
  15: {
    1: '58035', // Confluencia
    2: '58112', // Zapala
    3: '58014', // Añelo
    4: '58091', // Pehuenches
    5: '58042', // Chos Malal
    6: '58077', // Minas
    7: '58084', // Ñorquín
    8: '58063', // Loncopué
    9: '58105', // Picunches
    10: '58007', // Aluminé
    11: '58021', // Catán Lil
    12: '58098', // Picún Leufú
    13: '58028', // Collón Curá
    14: '58049', // Huiliches
    15: '58056', // Lácar
    16: '58070', // Los Lagos
  },
  16: {
    1: '62007', // Adolfo Alsina
    2: '62028', // Conesa
    3: '62077', // San Antonio
    4: '62084', // Valcheta
    5: '62049', // 9 de Julio
    6: '62091', // 25 de Mayo
    7: '62056', // Ñorquinco
    8: '62070', // Pilcaniyeu
    9: '62021', // Bariloche
    10: '62063', // Pichi Mahuida
    11: '62014', // Avellaneda
    12: '62042', // General Roca
    13: '62035', // El Cuy
  },
  17: {
    1: '66028', // Capital
    2: '66077', // La Caldera
    3: '66049', // General Güemes
    4: '66112', // Metán
    5: '66007', // Anta
    6: '66133', // Rivadavia
    7: '66126', // Orán
    8: '66056', // General José de San Martín
    9: '66070', // Iruya
    10: '66161', // Santa Victoria
    11: '66035', // Cerrillos
    12: '66042', // Chicoana
    13: '66098', // La Viña
    14: '66063', // Guachipas
    15: '66140', // Rosario de la Frontera
    16: '66084', // La Candelaria
    17: '66021', // Cafayate
    18: '66154', // San Carlos
    19: '66119', // Molinos
    20: '66014', // Cachi
    21: '66147', // Rosario de Lerma
    22: '66091', // La Poma
    23: '66105', // Los Andes
  },
  18: {
    1: '70028', // Capital
    2: '70098', // Santa Lucía
    3: '70042', // Chimbas
    4: '70084', // Rivadavia
    5: '70133', // Zonda
    6: '70077', // Rawson
    7: '70063', // 9 de Julio
    8: '70091', // San Martín
    9: '70014', // Angaco
    10: '70007', // Albardón
    11: '70112', // Ullum
    12: '70070', // Pocito
    13: '70105', // Sarmiento
    14: '70126', // 25 de Mayo
    15: '70035', // Caucete
    16: '70119', // Valle Fértil
    17: '70056', // Jáchal
    18: '70049', // Iglesia
    19: '70021', // Calingasta
  },
  19: {
    1: '74056', // Juan Martín de Pueyrredón
    2: '74021', // Coronel Pringles
    3: '74035', // General Pedernera
    4: '74028', // Chacabuco
    5: '74063', // Libertador General San Martín
    6: '74049', // Junín
    7: '74007', // Ayacucho
    8: '74014', // Belgrano
    9: '74042', // Gobernador Dupuy
  },
  20: {
    1: '78014', // Deseado
    2: '78035', // Lago Buenos Aires
    3: '78042', // Magallanes
    4: '78049', // Río Chico
    5: '78007', // Corpen Aike
    6: '78028', // Lago Argentino
    7: '78021', // Güer Aike
  },
  21: {
    1: '82007', // Belgrano
    2: '82014', // Caseros
    3: '82021', // Castellanos
    4: '82028', // Constitución
    5: '82035', // Garay
    6: '82042', // General López
    7: '82049', // General Obligado
    8: '82056', // Iriondo
    9: '82063', // La Capital
    10: '82063', // La Capital
    11: '82070', // Las Colonias
    12: '82077', // 9 de Julio
    13: '82084', // Rosario
    14: '82084', // Rosario
    15: '82084', // Rosario
    16: '82091', // San Cristóbal
    17: '82098', // San Javier
    18: '82105', // San Jerónimo
    19: '82112', // San Justo
    20: '82119', // San Lorenzo
    21: '82126', // San Martín
    22: '82133', // Vera
  },
  22: {
    1: '86049', // Capital
    2: '86028', // Avellaneda
    3: '86007', // Aguirre
    4: '86014', // Alberdi
    5: '86021', // Atamisqui
    6: '86035', // Banda
    7: '86042', // Belgrano
    8: '86056', // Copo
    9: '86063', // Choya
    10: '86070', // Figueroa
    11: '86084', // Guasayán
    12: '86091', // Jiménez
    13: '86105', // Loreto
    14: '86098', // Juan Felipe Ibarra
    15: '86112', // Mitre
    16: '86119', // Moreno
    17: '86126', // Ojo de Agua
    18: '86133', // Pellegrini
    19: '86140', // Quebrachos
    20: '86154', // Rivadavia
    21: '86161', // Robles
    22: '86147', // Río Hondo
    23: '86189', // Silípica
    24: '86175', // San Martín
    25: '86168', // Salavina
    26: '86182', // Sarmiento
    27: '86077', // General Taboada
  },
  23: {
    1: '90084', // Capital
    2: '90063', // Lules
    3: '90028', // Famaillá
    4: '90070', // Monteros
    5: '90021', // Chicligasta
    6: '90077', // Río Chico
    7: '90042', // Juan Bautista Alberdi
    8: '90049', // La Cocha
    9: '90035', // Graneros
    10: '90091', // Simoca
    11: '90056', // Leales
    12: '90014', // Cruz Alta
    13: '90007', // Burruyacú
    14: '90112', // Trancas
    15: '90119', // Yerba Buena
    16: '90105', // Tafí Viejo
    17: '90098', // Tafí del Valle
  },
  24: {
    1: '94015', // Ushuaia
    2: '94008', // Río Grande
    3: '94028', // Antártida Argentina
    5: '94011', // Tolhuin
  },
}

// Santa Fe renumbered its sections from 2023 onwards.
export const SECCIONES_SANTA_FE_DESDE_2023 = {
  1: '82063', // La Capital
  2: '82070', // Las Colonias
  3: '82105', // San Jerónimo
  4: '82035', // Garay
  5: '82021', // Castellanos
  6: '82126', // San Martín
  7: '82091', // San Cristóbal
  8: '82112', // San Justo
  9: '82049', // General Obligado
  10: '82133', // Vera
  11: '82098', // San Javier
  12: '82077', // 9 de Julio
  13: '82084', // Rosario
  14: '82014', // Caseros
  15: '82028', // Constitución
  16: '82042', // General López
  17: '82007', // Belgrano
  18: '82056', // Iriondo
  19: '82119', // San Lorenzo
}

export function departamentoDeSeccion(distritoId, seccionId, anio) {
  const distrito = Number(distritoId)
  const seccion = Number(seccionId)
  const tabla =
    distrito === 21 && anio >= 2023
      ? SECCIONES_SANTA_FE_DESDE_2023
      : SECCIONES_A_DEPARTAMENTOS[distrito]
  return tabla?.[seccion] ?? null
}
