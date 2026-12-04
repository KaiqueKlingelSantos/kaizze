import type { Location, LocationCategory } from '../types';

/**
 * Banco inicial de localizações.
 *
 * Para adicionar locais, inclua entradas aqui (e rode `npm run db:seed`) ou
 * insira registros diretamente na tabela `Location`. A lógica do jogo só
 * depende da interface `LocationCatalog`, nunca desta lista.
 */
export const CATEGORIES: LocationCategory[] = [
  { id: 'publicos', name: 'Lugares públicos' },
  { id: 'empresas', name: 'Empresas' },
  { id: 'comercio', name: 'Estabelecimentos comerciais' },
  { id: 'saude', name: 'Hospitais e saúde' },
  { id: 'educacao', name: 'Escolas' },
  { id: 'restaurantes', name: 'Restaurantes' },
  { id: 'aeroportos', name: 'Aeroportos e aviação' },
  { id: 'hoteis', name: 'Hotéis e hospedagem' },
  { id: 'historicos', name: 'Locais históricos' },
  { id: 'profissionais', name: 'Ambientes profissionais' },
  { id: 'ficticios', name: 'Lugares fictícios' },
  { id: 'entretenimento', name: 'Entretenimento' },
  { id: 'brasil', name: 'Brasil' },
  { id: 'esportes', name: 'Esportes' },
  { id: 'natureza', name: 'Natureza' },
  { id: 'lol', name: 'League of Legends (fã)' },
];

type Row = [id: string, name: string, description: string, roles: string];

const DATA: Record<string, Row[]> = {
  publicos: [
    ['praca-central', 'Praça central', 'Coração da cidade, sempre movimentada.', 'Pipoqueiro|Pombo-correio humano|Turista perdido|Guarda municipal|Músico de rua|Aposentado jogando xadrez'],
    ['biblioteca-municipal', 'Biblioteca municipal', 'Silêncio, estantes e um ar-condicionado barulhento.', 'Bibliotecária|Estudante de concurso|Escritor sem editora|Segurança|Criança na seção infantil|Pesquisador'],
    ['estacao-metro', 'Estação de metrô', 'Horário de pico, portas fechando.', 'Operador de trem|Ambulante|Passageiro atrasado|Segurança da estação|Artista de rua|Turista com mapa'],
    ['parque-urbano', 'Parque urbano', 'Gramado, lago e corredores matinais.', 'Corredor|Jardineiro|Passeador de cães|Vendedor de água de coco|Fotógrafo|Casal fazendo piquenique'],
    ['praia-lotada', 'Praia lotada', 'Domingo de sol, guarda-sóis por todo lado.', 'Salva-vidas|Vendedor de mate|Surfista|Turista queimado|Barraqueiro|Criança fazendo castelo'],
    ['rodoviaria', 'Rodoviária', 'Ônibus para todo canto do país.', 'Motorista de ônibus|Vendedor de passagens|Viajante com mala gigante|Carregador|Lanchonetista|Fiscal'],
    ['delegacia', 'Delegacia', 'Boletins, café requentado e plantão noturno.', 'Delegado|Escrivão|Detetive|Suspeito|Advogado de plantão|Vítima de furto'],
    ['feira-livre', 'Feira livre', 'Gritos de oferta e cheiro de pastel.', 'Feirante de frutas|Pasteleiro|Cliente pechinchando|Fiscal da prefeitura|Vendedor de temperos|Criança pedindo caldo de cana'],
    ['cemiterio', 'Cemitério', 'Silêncio, flores e mármore.', 'Coveiro|Viúva|Padre|Visitante de túmulo famoso|Florista|Vigia noturno'],
    ['prefeitura', 'Prefeitura', 'Burocracia, carimbos e reuniões.', 'Prefeito|Assessor|Cidadão reclamando|Recepcionista|Jornalista|Vereador'],
  ],
  empresas: [
    ['startup', 'Startup de tecnologia', 'Pufes, café gelado e deploy na sexta.', 'CEO de 24 anos|Desenvolvedora|Designer|Investidor|Estagiário|Gerente de produto'],
    ['banco', 'Agência bancária', 'Fila, senha e cofre forte.', 'Gerente|Caixa|Segurança|Cliente idoso|Assaltante disfarçado|Auditor'],
    ['agencia-publicidade', 'Agência de publicidade', 'Brainstorm às 22h.', 'Diretor de criação|Redator|Atendimento|Cliente exigente|Estagiária|Fotógrafo'],
    ['redacao-jornal', 'Redação de jornal', 'Fechamento da edição em 10 minutos.', 'Editor-chefe|Repórter investigativo|Fotojornalista|Revisora|Colunista|Fonte anônima'],
    ['call-center', 'Call center', 'Headsets e scripts decorados.', 'Atendente|Supervisora|Cliente irritado ao telefone|Técnico de TI|Treinador|Analista de qualidade'],
    ['fabrica-automoveis', 'Fábrica de automóveis', 'Linha de montagem robotizada.', 'Engenheiro|Operador de robô|Inspetor de qualidade|Soldador|Gerente de turno|Visitante da imprensa'],
    ['escritorio-advocacia', 'Escritório de advocacia', 'Processos empilhados e ternos.', 'Sócio sênior|Advogada júnior|Estagiário|Cliente acusado|Secretária|Perito'],
    ['estudio-games', 'Estúdio de jogos', 'Crunch antes do lançamento.', 'Game designer|Programador|Artista 3D|Testador|Produtor|Compositor'],
    ['canteiro-obras', 'Canteiro de obras', 'Capacetes, betoneira e prazo apertado.', 'Mestre de obras|Engenheira civil|Pedreiro|Eletricista|Fiscal da obra|Operador de guindaste'],
    ['emissora-tv', 'Emissora de TV', 'No ar em 3, 2, 1...', 'Apresentadora|Câmera|Diretor de programa|Maquiadora|Convidado nervoso|Produtor'],
  ],
  comercio: [
    ['supermercado', 'Supermercado', 'Carrinhos com rodinha torta.', 'Caixa|Repositor|Açougueiro|Cliente com lista|Gerente|Degustadora'],
    ['shopping', 'Shopping center', 'Ar-condicionado e vitrines.', 'Vendedor de loja|Segurança|Adolescente passeando|Faxineiro|Papai Noel temporário|Cliente com sacolas'],
    ['farmacia', 'Farmácia', 'Aberta 24 horas.', 'Farmacêutica|Balconista|Cliente com receita|Entregador|Representante de laboratório|Caixa'],
    ['barbearia', 'Barbearia', 'Futebol na TV e navalha afiada.', 'Barbeiro|Cliente de barba longa|Aprendiz|Dono da barbearia|Cliente esperando|Vendedor de produtos'],
    ['posto-gasolina', 'Posto de gasolina', 'Conveniência aberta de madrugada.', 'Frentista|Caminhoneiro|Atendente da conveniência|Motorista de aplicativo|Gerente|Mecânico'],
    ['loja-departamentos', 'Loja de departamentos', 'Liquidação de fim de ano.', 'Vendedora|Gerente de setor|Cliente devolvendo produto|Segurança|Estoquista|Caixa'],
    ['joalheria', 'Joalheria', 'Vitrines blindadas e veludo.', 'Joalheiro|Cliente milionário|Segurança|Noivo nervoso|Avaliador|Ladrão elegante'],
    ['livraria', 'Livraria', 'Cheiro de livro novo e café.', 'Livreiro|Autor em sessão de autógrafos|Leitor|Estudante|Barista|Crítico literário'],
    ['pet-shop', 'Pet shop', 'Banho, tosa e latidos.', 'Tosador|Veterinária|Dono de cachorro|Atendente|Cliente com gato bravo|Entregador de ração'],
    ['oficina-mecanica', 'Oficina mecânica', 'Graxa, peças e orçamento surpresa.', 'Mecânico|Dono da oficina|Cliente desconfiado|Aprendiz|Eletricista automotivo|Vendedor de peças'],
  ],
  saude: [
    ['pronto-socorro', 'Pronto-socorro', 'Plantão lotado de sábado.', 'Médica plantonista|Enfermeiro|Paciente com dor|Acompanhante|Recepcionista|Socorrista'],
    ['centro-cirurgico', 'Centro cirúrgico', 'Luzes fortes e bisturi.', 'Cirurgião|Anestesista|Instrumentadora|Paciente anestesiado|Residente|Enfermeira-chefe'],
    ['maternidade', 'Maternidade', 'Choro de recém-nascido.', 'Obstetra|Pai ansioso|Parteira|Avó emocionada|Pediatra|Enfermeira'],
    ['clinica-odontologica', 'Clínica odontológica', 'Barulho de broca.', 'Dentista|Paciente com medo|Auxiliar|Recepcionista|Criança com aparelho|Protético'],
    ['hospital-psiquiatrico', 'Hospital psiquiátrico', 'Corredores longos e silenciosos.', 'Psiquiatra|Paciente|Enfermeiro|Visitante|Terapeuta ocupacional|Diretor clínico'],
    ['laboratorio-analises', 'Laboratório de análises', 'Jejum de 12 horas.', 'Biomédica|Paciente em jejum|Coletora|Recepcionista|Motoboy de amostras|Técnico'],
    ['hospital-veterinario', 'Hospital veterinário', 'Pacientes de quatro patas.', 'Veterinário|Dono preocupado|Auxiliar|Cirurgiã|Recepcionista|Estagiária'],
    ['fisioterapia', 'Clínica de fisioterapia', 'Elásticos, bolas e alongamentos.', 'Fisioterapeuta|Atleta lesionado|Idoso em reabilitação|Recepcionista|Estagiário|Massagista'],
    ['uti', 'UTI', 'Monitores apitando sem parar.', 'Intensivista|Enfermeira|Paciente|Fisioterapeuta|Familiar|Técnico de equipamentos'],
    ['hospital-campanha', 'Hospital de campanha', 'Tendas montadas às pressas.', 'Médico voluntário|Militar|Ferido|Coordenadora|Tradutor|Motorista de ambulância'],
  ],
  educacao: [
    ['escola-primaria', 'Escola primária', 'Recreio barulhento.', 'Professora|Diretora|Aluno|Merendeira|Inspetor|Pai na reunião'],
    ['universidade', 'Universidade', 'Campus, provas e trotes.', 'Professor doutor|Calouro|Veterano|Reitor|Bolsista|Funcionário da secretaria'],
    ['cursinho', 'Cursinho pré-vestibular', 'Apostilas e simulados.', 'Professor de química|Vestibulando|Coordenadora|Monitor|Mãe preocupada|Plantonista de dúvidas'],
    ['escola-idiomas', 'Escola de idiomas', 'Hello, bonjour, hola.', 'Professor nativo|Aluno iniciante|Executivo|Recepcionista|Coordenadora|Intercambista'],
    ['internato', 'Internato', 'Regras rígidas e dormitórios.', 'Diretor|Aluno novato|Monitora|Cozinheira|Professor de latim|Zelador'],
    ['lab-quimica', 'Laboratório de química escolar', 'Jalecos e tubos de ensaio.', 'Professor de química|Aluno desastrado|Técnico de laboratório|Aluna nerd|Coordenador|Bombeiro de plantão'],
    ['formatura', 'Formatura', 'Becas, discursos e choro.', 'Orador da turma|Paraninfo|Formando|Pai orgulhoso|Fotógrafo|Cerimonialista'],
    ['ginasio-escola', 'Ginásio da escola', 'Jogos interclasse.', 'Professor de educação física|Atleta da turma|Torcedor|Árbitro|Diretor|Aluno no banco'],
    ['creche', 'Creche', 'Soneca, massinha e choro.', 'Educadora|Bebê|Mãe apressada|Cozinheira|Diretora|Auxiliar'],
    ['autoescola', 'Autoescola', 'Baliza e nervosismo.', 'Instrutor|Aluno nervoso|Examinador do Detran|Recepcionista|Aluna confiante|Dono'],
  ],
  restaurantes: [
    ['pizzaria', 'Pizzaria', 'Forno a lenha e borda recheada.', 'Pizzaiolo|Garçom|Cliente|Motoboy|Caixa|Dono italiano'],
    ['churrascaria', 'Churrascaria', 'Rodízio sem fim.', 'Passador de carne|Churrasqueiro|Cliente faminto|Maître|Garçom|Vegetariano perdido'],
    ['restaurante-japones', 'Restaurante japonês', 'Esteira de sushi.', 'Sushiman|Cliente com hashi|Garçonete|Gerente|Crítico gastronômico|Ajudante de cozinha'],
    ['food-truck', 'Food truck', 'Fila na calçada.', 'Chef|Atendente|Cliente|Fiscal sanitário|Músico ao lado|Influenciador'],
    ['cafeteria', 'Cafeteria', 'Notebooks e latte art.', 'Barista|Freelancer|Cliente apressado|Confeiteira|Gerente|Estudante'],
    ['lanchonete-estrada', 'Lanchonete de estrada', 'Pão de queijo às 3 da manhã.', 'Caminhoneiro|Cozinheiro|Viajante|Atendente|Motorista de ônibus|Dono'],
    ['restaurante-estrelado', 'Restaurante estrelado', 'Menu degustação de 14 etapas.', 'Chef estrelado|Sommelier|Crítico|Cliente rico|Sous-chef|Maître'],
    ['padaria', 'Padaria', 'Pão quentinho às 6h.', 'Padeiro|Balconista|Cliente da manhã|Confeiteira|Caixa|Entregador'],
    ['sorveteria', 'Sorveteria', 'Fila no verão.', 'Sorveteiro|Criança indecisa|Casal|Caixa|Fornecedor|Gerente'],
    ['boteco', 'Boteco de esquina', 'Cerveja gelada e petisco.', 'Garçom|Dono do bar|Cliente fiel|Músico de pagode|Cozinheira|Torcedor'],
  ],
  aeroportos: [
    ['terminal-embarque', 'Terminal de embarque', 'Última chamada para o portão 12.', 'Agente de embarque|Passageiro atrasado|Segurança|Piloto|Faxineiro|Família viajando'],
    ['torre-controle', 'Torre de controle', 'Radares e rádio.', 'Controlador de voo|Supervisor|Meteorologista|Técnico de radar|Estagiário|Inspetor'],
    ['aviao-comercial', 'Avião comercial', 'Turbulência a 10 mil metros.', 'Piloto|Comissária|Passageiro com medo|Bebê chorando|Executivo|Copiloto'],
    ['jato-particular', 'Jato particular', 'Champanhe e assentos de couro.', 'Magnata|Piloto|Comissário|Segurança particular|Assistente pessoal|Celebridade'],
    ['alfandega', 'Alfândega', 'Nada a declarar?', 'Fiscal|Passageiro suspeito|Cão farejador|Contrabandista|Turista|Supervisor'],
    ['hangar', 'Hangar de manutenção', 'Aviões abertos e ferramentas.', 'Mecânico de aeronaves|Engenheira|Inspetor|Piloto de teste|Almoxarife|Pintor'],
    ['esteira-bagagens', 'Esteira de bagagens', 'Onde está minha mala?', 'Carregador|Passageiro sem mala|Atendente de achados|Segurança|Taxista|Turista'],
    ['sala-vip', 'Sala VIP', 'Buffet liberado e silêncio.', 'Executivo|Atendente|Celebridade|Bartender|Viajante frequente|Recepcionista'],
    ['heliporto', 'Heliporto', 'Hélices girando no topo do prédio.', 'Piloto de helicóptero|Empresário|Segurança|Mecânico|Médico de resgate|Jornalista'],
    ['free-shop', 'Free shop', 'Perfumes e chocolates gigantes.', 'Vendedora|Turista|Caixa|Fiscal|Comprador compulsivo|Gerente'],
  ],
  hoteis: [
    ['hotel-cinco-estrelas', 'Hotel cinco estrelas', 'Lustres, mármore e mensageiros.', 'Concierge|Hóspede famoso|Camareira|Mensageiro|Gerente|Chef do restaurante'],
    ['pousada-praia', 'Pousada na praia', 'Rede e café da manhã caseiro.', 'Dona da pousada|Mochileiro|Casal em lua de mel|Cozinheira|Surfista|Recepcionista'],
    ['resort', 'Resort all-inclusive', 'Pulseirinha e piscina com bar.', 'Animador|Hóspede|Bartender|Salva-vidas|Gerente|Massagista'],
    ['hostel', 'Hostel', 'Beliches e viajantes do mundo todo.', 'Recepcionista|Mochileiro|Voluntário|Turista perdido|Dono|Músico viajante'],
    ['motel-estrada', 'Motel de beira de estrada', 'Placa de néon piscando.', 'Recepcionista noturno|Caminhoneiro|Hóspede misterioso|Camareira|Detetive particular|Dono'],
    ['hotel-fazenda', 'Hotel fazenda', 'Cavalos, fogão a lenha e trilha.', 'Fazendeiro|Monitor de atividades|Família hospedada|Cozinheira|Tratador de cavalos|Recepcionista'],
    ['cruzeiro', 'Navio de cruzeiro', 'Alto-mar e buffet 24h.', 'Capitão|Animadora|Passageiro enjoado|Garçom|Cantor do show|Médico de bordo'],
    ['hotel-gelo', 'Hotel de gelo', 'Tudo feito de gelo, inclusive a cama.', 'Escultor de gelo|Turista friorento|Guia|Recepcionista|Fotógrafo|Bartender'],
    ['spa', 'Spa', 'Silêncio, aromas e roupões.', 'Massoterapeuta|Hóspede estressado|Recepcionista|Esteticista|Instrutora de yoga|Gerente'],
    ['chale-esqui', 'Chalé de esqui', 'Neve, lareira e chocolate quente.', 'Instrutor de esqui|Turista|Bartender|Socorrista|Recepcionista|Snowboarder'],
  ],
  historicos: [
    ['coliseu', 'Coliseu romano', 'Gladiadores e multidão.', 'Gladiador|Imperador|Senador|Vendedor de pão|Domador de leões|Escravo liberto'],
    ['piramides', 'Pirâmides do Egito', 'Construção sob o sol do deserto.', 'Faraó|Sacerdote|Escriba|Arquiteto|Trabalhador|Mercador'],
    ['castelo-medieval', 'Castelo medieval', 'Muralhas e banquete do rei.', 'Rei|Cavaleiro|Bobo da corte|Ferreiro|Princesa|Arqueiro'],
    ['navio-pirata', 'Navio pirata', 'Bandeira negra no mastro.', 'Capitão pirata|Imediato|Cozinheiro|Prisioneiro|Papagaio de estimação humano|Vigia no cesto'],
    ['muralha-china', 'Muralha da China', 'Sentinelas no alto da muralha.', 'Soldado|General|Mensageiro|Construtor|Mercador|Monge'],
    ['transatlantico-1912', 'Transatlântico de 1912', 'Viagem inaugural pelo Atlântico.', 'Capitão|Passageiro da primeira classe|Foguista|Músico da orquestra|Passageira da terceira classe|Telegrafista'],
    ['trincheira', 'Trincheira da Primeira Guerra', 'Lama, arame farpado e espera.', 'Soldado|Sargento|Médico de campo|Mensageiro|Correspondente de guerra|Cozinheiro'],
    ['mosteiro', 'Mosteiro', 'Voto de silêncio e manuscritos.', 'Abade|Monge copista|Noviço|Peregrino|Jardineiro|Cozinheiro'],
    ['saloon', 'Saloon do Velho Oeste', 'Portas vaivém e piano.', 'Xerife|Pistoleiro|Pianista|Barman|Garimpeiro|Dançarina'],
    ['corte-versalhes', 'Corte de Versalhes', 'Bailes, perucas e intrigas.', 'Rei|Rainha|Cortesão|Jardineiro|Mestre de cerimônias|Espiã da corte'],
  ],
  profissionais: [
    ['plataforma-petroleo', 'Plataforma de petróleo', 'Alto-mar, turnos de 14 dias.', 'Engenheiro de petróleo|Sondador|Técnico de segurança|Cozinheiro|Piloto de helicóptero|Mergulhador'],
    ['estacao-espacial', 'Estação espacial', 'Gravidade zero.', 'Comandante|Engenheira de voo|Cientista|Turista espacial|Médico|Técnico de comunicação'],
    ['submarino', 'Submarino', 'Silêncio a 300 metros de profundidade.', 'Capitão|Operador de sonar|Cozinheiro|Engenheiro|Marinheiro|Oficial de armas'],
    ['quartel', 'Quartel do exército', 'Toque de alvorada às 5h.', 'Sargento|Recruta|Coronel|Cozinheiro|Médico|Sentinela'],
    ['bombeiros', 'Corpo de bombeiros', 'Sirene e escada magirus.', 'Bombeiro|Comandante|Motorista do caminhão|Socorrista|Operador de rádio|Recruta'],
    ['tribunal', 'Tribunal', 'Ordem no tribunal!', 'Juíza|Promotor|Advogado de defesa|Réu|Testemunha|Jurado'],
    ['mina-carvao', 'Mina de carvão', 'Escuridão e capacetes com lanterna.', 'Mineiro|Engenheiro de minas|Supervisor|Técnico de segurança|Geólogo|Operador de elevador'],
    ['fazenda', 'Fazenda', 'Colheita e gado.', 'Fazendeiro|Peão|Veterinário|Tratorista|Comprador de grãos|Cozinheira'],
    ['laboratorio-pesquisa', 'Laboratório de pesquisa', 'Experimentos secretos.', 'Cientista-chefe|Pesquisadora|Técnico|Cobaia voluntária|Segurança|Investidor'],
    ['usina-nuclear', 'Usina nuclear', 'Painéis, alarmes e radiação controlada.', 'Engenheiro nuclear|Operador da sala de controle|Inspetor|Segurança|Técnico de manutenção|Físico'],
  ],
  ficticios: [
    ['base-vilao', 'Base secreta de vilão', 'Vulcão adormecido e botão vermelho.', 'Vilão|Capanga|Cientista contratado|Prisioneiro|Agente infiltrado|Gato de estimação humano'],
    ['escola-magia', 'Escola de magia', 'Varinhas, poções e escadas que mudam.', 'Diretor arcano|Aluno|Professor de poções|Zelador|Fantasma residente|Monitor'],
    ['nave-alienigena', 'Nave alienígena', 'Luzes estranhas e tecnologia avançada.', 'Comandante alienígena|Humano abduzido|Cientista extraterrestre|Piloto|Tradutor|Robô de limpeza'],
    ['cidade-submersa', 'Cidade submersa', 'Ruínas no fundo do oceano.', 'Rei do mar|Mergulhador explorador|Sereia|Arqueólogo|Guarda|Comerciante de pérolas'],
    ['castelo-assombrado', 'Castelo assombrado', 'Rangidos e retratos que observam.', 'Fantasma|Caçador de fantasmas|Mordomo|Herdeiro|Médium|Visitante corajoso'],
    ['lab-cientista-maluco', 'Laboratório de cientista maluco', 'Raios, frascos borbulhando e explosões.', 'Cientista maluco|Assistente corcunda|Criatura|Inspetor sanitário|Vizinho curioso|Jornalista'],
    ['vila-noel', 'Vila do Polo Norte', 'Oficina de presentes em dezembro.', 'Papai Noel|Elfo|Mamãe Noel|Rena|Carteiro|Inspetor de brinquedos'],
    ['colonia-marte', 'Colônia em Marte', 'Domos pressurizados e poeira vermelha.', 'Governador da colônia|Botânica|Engenheiro|Médico|Minerador|Recém-chegado da Terra'],
    ['reino-dragoes', 'Reino dos dragões', 'Montanhas e cavaleiros alados.', 'Domador de dragões|Rainha|Ferreiro|Bardo|Mago|Escudeiro'],
    ['bunker', 'Bunker pós-apocalíptico', 'Racionamento e rádio chiando.', 'Líder do bunker|Médica|Engenheiro|Sobrevivente novato|Guarda|Contador de suprimentos'],
  ],
  entretenimento: [
    ['cinema', 'Cinema', 'Pipoca e celular no silencioso.', 'Bilheteiro|Pipoqueiro|Projecionista|Casal|Crítico de cinema|Criança com medo'],
    ['estadio', 'Estádio de futebol', 'Final do campeonato.', 'Jogador|Torcedor|Árbitro|Vendedor de cerveja|Narrador|Técnico'],
    ['show-rock', 'Show de rock', 'Guitarras e mosh.', 'Vocalista|Baterista|Roadie|Fã na grade|Segurança|Técnico de som'],
    ['circo', 'Circo', 'Lona colorida e picadeiro.', 'Palhaço|Trapezista|Mágico|Domador|Espectador|Mestre de cerimônias'],
    ['parque-diversoes', 'Parque de diversões', 'Montanha-russa e algodão-doce.', 'Operador de brinquedo|Criança|Vendedor de algodão-doce|Segurança|Mascote|Pai cansado'],
    ['cassino', 'Cassino', 'Fichas, roleta e luzes.', 'Crupiê|Apostador|Segurança|Bartender|Gerente|Trapaceiro profissional'],
    ['museu-arte', 'Museu de arte', 'Obras raras e alarmes.', 'Curadora|Guia|Turista|Segurança|Restaurador|Ladrão de arte'],
    ['teatro', 'Teatro', 'Cortinas, palco e aplausos.', 'Ator principal|Diretor|Contrarregra|Espectador|Bilheteira|Ponto'],
    ['boliche', 'Boliche', 'Strike!', 'Jogador profissional|Atendente|Grupo de amigos|Técnico das pistas|Lanchonetista|Aniversariante'],
    ['zoologico', 'Zoológico', 'Visitantes, jaulas e tratadores.', 'Tratador|Veterinária|Visitante|Guia|Criança curiosa|Fotógrafo de natureza'],
  ],
  brasil: [
    ['cristo-redentor', 'Cristo Redentor', 'Mirante lotado, selfie com os braços abertos.', 'Guia turístico|Fotógrafo de selfie|Vendedor de água|Turista gringo|Segurança do mirante|Noivos em sessão de fotos'],
    ['sapucai', 'Desfile na Sapucaí', 'Carnaval, bateria e arquibancada cantando.', 'Mestre de bateria|Porta-bandeira|Jurado|Passista|Carnavalesco|Folião na arquibancada'],
    ['maracana', 'Maracanã em dia de clássico', 'Torcidas, bandeiras e gritos de gol.', 'Torcedor organizado|Vendedor de mate|Repórter de campo|Juiz|Gandula|Segurança do estádio'],
    ['mercadao', 'Mercadão de São Paulo', 'Sanduíche de mortadela e frutas exóticas.', 'Feirante de frutas|Turista com fome|Chef comprando insumos|Vendedor de mortadela|Fiscal|Fotógrafo de comida'],
    ['pelourinho', 'Pelourinho', 'Casarões coloridos e tambores no fim de tarde.', 'Percussionista|Baiana do acarajé|Capoeirista|Turista|Guia histórico|Artesão'],
    ['avenida-paulista', 'Avenida Paulista', 'Prédios, ciclovia e domingo sem carros.', 'Executivo apressado|Artista de rua|Ciclista|Vendedor ambulante|Manifestante|Turista no museu'],
    ['festa-junina', 'Festa junina', 'Quadrilha, fogueira e pescaria.', 'Noivo da quadrilha|Barraqueira de quentão|Sanfoneiro|Criança na pescaria|Padre da festa|Organizador'],
    ['reveillon-copacabana', 'Réveillon em Copacabana', 'Fogos à meia-noite e roupa branca.', 'Ambulante de espumante|Turista|Salva-vidas|Policial|Músico do palco|Pulador de sete ondas'],
    ['churrasco-laje', 'Churrasco na laje', 'Pagode, carvão e a vizinhança toda.', 'Churrasqueiro|Tio do pavê|Cantor de pagode|Vizinho reclamão|Criança correndo|Responsável pelo gelo'],
    ['cataratas-iguacu', 'Cataratas do Iguaçu', 'Passarela molhada e capa de chuva.', 'Guia do parque|Turista encharcado|Fotógrafo|Piloto de barco|Biólogo|Vendedor de capa de chuva'],
  ],
  esportes: [
    ['vestiario', 'Vestiário de futebol', 'Preleção, chuteiras e nervosismo antes do jogo.', 'Técnico|Capitão|Massagista|Goleiro reserva|Roupeiro|Preparador físico'],
    ['ringue-boxe', 'Ringue de boxe', 'Luvas, gongo e plateia gritando.', 'Lutador|Treinador de canto|Árbitro|Locutor|Médico do evento|Ring girl'],
    ['quadra-tenis', 'Quadra de tênis', 'Silêncio no saque, gritos no ponto.', 'Tenista|Juiz de cadeira|Boleiro|Treinador|Torcedor de chapéu|Comentarista'],
    ['piscina-olimpica', 'Piscina olímpica', 'Cloro, raias e cronômetro.', 'Nadador|Técnico de natação|Juiz de virada|Salva-vidas|Fotógrafo esportivo|Torcedor'],
    ['box-formula-1', 'Box da Fórmula 1', 'Troca de pneus em dois segundos.', 'Piloto|Engenheiro de corrida|Mecânico de pneus|Chefe de equipe|Repórter|Convidado VIP'],
    ['academia', 'Academia de musculação', 'Espelhos, halteres e playlist alta.', 'Personal trainer|Fisiculturista|Iniciante perdido|Recepcionista|Nutricionista|Influenciador fitness'],
    ['velodromo', 'Prova de ciclismo', 'Pelotão, subida e garrafinhas voando.', 'Ciclista|Mecânico de bike|Diretor esportivo|Motociclista da TV|Torcedor na beira da estrada|Juiz de prova'],
    ['campo-golfe', 'Campo de golfe', 'Gramado impecável e silêncio na tacada.', 'Golfista|Caddie|Instrutor|Jardineiro|Empresário fechando negócio|Motorista do carrinho'],
    ['pista-atletismo', 'Pista de atletismo', 'Largada, cronômetro e salto em distância.', 'Velocista|Juiz de largada|Treinador|Fotógrafo de chegada|Saltador|Fisioterapeuta'],
    ['maratona', 'Maratona de rua', 'Milhares de corredores e copos d\'água.', 'Corredor amador|Atleta de elite|Voluntário da água|Fotógrafo|Médico de plantão|Torcedor com cartaz'],
  ],
  natureza: [
    ['floresta-amazonica', 'Floresta Amazônica', 'Calor úmido, rio largo e canto de pássaros.', 'Guia ribeirinho|Biólogo|Turista de aventura|Fotógrafo de natureza|Barqueiro|Pesquisador de plantas'],
    ['acampamento', 'Acampamento na montanha', 'Barraca, fogueira e céu estrelado.', 'Escoteiro|Guia de trilha|Campista novato|Cozinheiro da fogueira|Fotógrafo de estrelas|Guarda-parque'],
    ['vulcao', 'Vulcão ativo', 'Fumaça, rocha quente e cheiro de enxofre.', 'Vulcanólogo|Guia local|Turista corajoso|Fotógrafo|Piloto de drone|Repórter'],
    ['deserto', 'Deserto do Saara', 'Dunas sem fim e caravana de camelos.', 'Guia beduíno|Turista|Fotógrafo|Condutor de camelo|Pesquisador|Viajante perdido'],
    ['recife-corais', 'Recife de corais', 'Água cristalina, peixes e máscara de mergulho.', 'Instrutor de mergulho|Biólogo marinho|Turista de snorkel|Fotógrafo submarino|Capitão do barco|Salva-vidas'],
    ['caverna', 'Caverna', 'Escuro, estalactites e eco.', 'Espeleólogo|Guia com lanterna|Turista com medo|Geólogo|Fotógrafo|Morcego (disfarçado)'],
    ['safari', 'Safári na savana', 'Jipe aberto, leões e binóculos.', 'Guia de safári|Motorista do jipe|Turista|Fotógrafo de vida selvagem|Veterinário|Guarda florestal'],
    ['ilha-deserta', 'Ilha deserta', 'Areia branca, coqueiros e nenhum sinal de celular.', 'Náufrago|Pescador|Piloto do hidroavião|Turista perdido|Biólogo|Caçador de tesouros'],
    ['pantanal', 'Pantanal', 'Jacarés, tuiuiús e estrada de terra.', 'Peão pantaneiro|Guia de observação|Fotógrafo|Pesquisador|Piloteiro de barco|Turista'],
    ['estacao-antartica', 'Estação na Antártica', 'Frio extremo, pinguins e laboratório isolado.', 'Cientista|Cozinheiro da base|Militar da marinha|Meteorologista|Médico da base|Biólogo de pinguins'],
  ],
  lol: [
    ['summoners-rift', "Summoner's Rift", 'Três rotas, a selva e o Barão te esperando.', 'Topo|Caçador|Meio|Atirador|Suporte|Arauto do Rift'],
    ['abismo-uivante', 'Abismo Uivante', 'Uma ponte só, neve e luta o tempo todo.', 'Poro|Jogador do ARAM|Atirador|Mago|Tanque|Suporte'],
    ['piltover', 'Piltover', 'Cidade do progresso, torres e invenções hextec.', 'Jayce|Vi|Caitlyn|Heimerdinger|Camille|Ezreal|Orianna|Seraphine'],
    ['zaun', 'Zaun', 'Fumaça química, becos e química proibida.', 'Jinx|Ekko|Singed|Viktor|Warwick|Twitch|Zac|Dr. Mundo'],
    ['demacia', 'Demacia', 'Muralhas brancas, cavaleiros e ordem.', 'Garen|Lux|Jarvan IV|Galio|Fiora|Quinn|Shyvana|Xin Zhao'],
    ['noxus', 'Noxus', 'Império forte, arena e estratégia militar.', 'Darius|Draven|Katarina|Swain|LeBlanc|Talon|Sion|Samira'],
    ['ionia', 'Ionia', 'Templos, flores e magia espiritual.', 'Ahri|Yasuo|Irelia|Shen|Zed|Karma|Master Yi|Lee Sin'],
    ['aguas-de-sentina', 'Águas de Sentina', 'Porto pirata, monstros marinhos e apostas.', 'Miss Fortune|Gangplank|Twisted Fate|Graves|Pyke|Nautilus|Illaoi|Nilah'],
    ['freljord', 'Freljord', 'Gelo eterno, tribos e bestas da neve.', 'Ashe|Sejuani|Lissandra|Braum|Tryndamere|Olaf|Anivia|Volibear'],
    ['ilha-das-sombras', 'Ilha das Sombras', 'Névoa negra e almas perdidas.', 'Thresh|Hecarim|Kalista|Viego|Yorick|Karthus|Gwen|Maokai'],
    ['shurima', 'Shurima', 'Deserto, ruínas e um império que renasce.', "Azir|Nasus|Renekton|Sivir|Xerath|Amumu|Rammus|K'Sante"],
    ['bandopolis', 'Bandópolis', 'Tudo pequeno, colorido e cheio de truques.', 'Teemo|Tristana|Lulu|Veigar|Corki|Rumble|Ziggs|Kennen'],
  ],
};
export const LOCATIONS: Location[] = Object.entries(DATA).flatMap(([categoryId, rows]) =>
  rows.map(([id, name, description, roles]) => ({
    id,
    name,
    categoryId,
    description,
    roles: roles.split('|'),
  })),
);

const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

/** Categoria dos campeões no modo "Campeão secreto". */
export const CHAMPION_CATEGORY = { id: 'campeao', name: 'Campeão de League of Legends' } as const;

/**
 * Elenco completo de LoL por região (só nomes, nenhuma arte da Riot). As dez
 * primeiras regiões também são locais do jogo; os 8 primeiros nomes de cada uma
 * são as funções desses locais e mantêm os ids que já existiam.
 */
const CHAMPION_ROSTER: Record<string, { name: string; champions: string }> = {
  piltover: { name: 'Piltover', champions: 'Jayce|Vi|Caitlyn|Heimerdinger|Camille|Ezreal|Orianna|Seraphine' },
  zaun: { name: 'Zaun', champions: 'Jinx|Ekko|Singed|Viktor|Warwick|Twitch|Zac|Dr. Mundo|Blitzcrank|Janna|Renata Glasc|Urgot|Zeri' },
  demacia: { name: 'Demacia', champions: 'Garen|Lux|Jarvan IV|Galio|Fiora|Quinn|Shyvana|Xin Zhao|Kayle|Lucian|Morgana|Poppy|Sona|Sylas|Vayne' },
  noxus: {
    name: 'Noxus',
    champions: 'Darius|Draven|Katarina|Swain|LeBlanc|Talon|Sion|Samira|Ambessa|Annie|Briar|Cassiopeia|Elise|Kled|Mel|Mordekaiser|Rell|Riven|Vladimir',
  },
  ionia: {
    name: 'Ionia',
    champions:
      'Ahri|Yasuo|Irelia|Shen|Zed|Karma|Master Yi|Lee Sin|Akali|Hwei|Ivern|Jhin|Kayn|Lillia|Rakan|Sett|Soraka|Syndra|Varus|Wukong|Xayah|Yone|Yunara',
  },
  'aguas-de-sentina': { name: 'Águas de Sentina', champions: 'Miss Fortune|Gangplank|Twisted Fate|Graves|Pyke|Nautilus|Illaoi|Nilah|Fizz|Tahm Kench' },
  freljord: {
    name: 'Freljord',
    champions: 'Ashe|Sejuani|Lissandra|Braum|Tryndamere|Olaf|Anivia|Volibear|Aurora|Gnar|Gragas|Nunu & Willump|Ornn|Trundle|Udyr',
  },
  'ilha-das-sombras': { name: 'Ilha das Sombras', champions: 'Thresh|Hecarim|Kalista|Viego|Yorick|Karthus|Gwen|Maokai|Vex' },
  shurima: { name: 'Shurima', champions: "Azir|Nasus|Renekton|Sivir|Xerath|Amumu|Rammus|K'Sante|Akshan|Naafiri|Taliyah" },
  bandopolis: { name: 'Bandópolis', champions: 'Teemo|Tristana|Lulu|Veigar|Corki|Rumble|Ziggs|Kennen|Yuumi' },
  targon: { name: 'Targon', champions: 'Aphelios|Aurelion Sol|Diana|Leona|Pantheon|Taric|Zoe' },
  vazio: { name: 'O Vazio', champions: "Bel'Veth|Cho'Gath|Kai'Sa|Kassadin|Kha'Zix|Kog'Maw|Malzahar|Rek'Sai|Vel'Koz" },
  ixtal: { name: 'Ixtal', champions: 'Malphite|Milio|Neeko|Nidalee|Qiyana|Rengar|Skarner|Zyra' },
  runeterra: {
    name: 'Runeterra',
    champions: 'Aatrox|Alistar|Bard|Brand|Evelynn|Fiddlesticks|Jax|Kindred|Nami|Nocturne|Ryze|Senna|Shaco|Smolder|Zilean',
  },
};

/**
 * Campeões para o modo "Campeão secreto": cada um vira um "local" da
 * partida, com a região na descrição. O id guarda a região para a arte.
 * Cada partida sorteia CHAMPION_POOL_SIZE deles.
 */
export const CHAMPIONS: Location[] = Object.entries(CHAMPION_ROSTER).flatMap(([regionId, region]) =>
  region.champions.split('|').map((name) => ({
    id: `champ-${regionId}-${slug(name)}`,
    name,
    categoryId: CHAMPION_CATEGORY.id,
    description: region.name,
    roles: [],
  })),
);
