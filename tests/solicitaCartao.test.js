// ==========================================
// IDENTIFICAÇÃO DO GRUPO
// ==========================================

// Informe o número do grupo:
const grupo = 'GRUPO 03';

// Informe os nomes completos dos integrantes:
const integrantes = ['Francisco Sávio Sousa da Cunha'];

console.log(`Executando testes do ${grupo}`);
console.log(`Integrantes: ${integrantes.join(', ')}`);

// ==========================================
// TESTES AUTOMATIZADOS
// ==========================================

// Substitui o módulo real de consulta por um mock (simulação) do Jest.
jest.mock('../src/consultaCliente');

const { consultarInadimplencia } = require('../src/consultaCliente');
const { solicitarCartao } = require('../src/solicitaCartao');

describe('solicitarCartao', () => {
  beforeEach(() => {
    
    // Reseta o histórico de chamadas E os valores de retorno (mockReturnValue)
    // configurados nos testes anteriores, garantindo que um teste não interfira no outro.
    jest.resetAllMocks();
  });

  // ==========================================
  // A - Testes de Validação da Idade
  // ==========================================

  describe('Validação da idade', () => {
    // Verifica se a função lança erro para menores de 18 anos
    test('deve dar erro quando a idade for menor que 18', () => {
      expect(() => solicitarCartao('Ana', 17, '12345678900', 2000)).toThrow(
        'Idade inválida'
      );
    });

    // Verifica se a função rejeita idades decimais (não inteiras)
    test('deve dar erro quando a idade não for inteira', () => {
      expect(() => solicitarCartao('Ana', 19.5, '12345678900', 2000)).toThrow(
        'Idade inválida'
      );
    });

    // Verifica se a função não consulta a inadimplência para idades inválidas
    test.each([17, 19.5])(
      'não deve consulta inadimplência quando a idade for inválida',
      (idadeInvalida) => {
        expect(() =>
          solicitarCartao('Ana', idadeInvalida, '12345678900', 2000)
        ).toThrow('Idade inválida');
        expect(consultarInadimplencia).not.toHaveBeenCalled();
      }
    );

    // Testa o valor limite mínimo válido (18 anos)
    test('deve deixar passar quando a idade for exatamente 18', () => {
      consultarInadimplencia.mockReturnValue(false);

      const resultado = solicitarCartao('Ana', 18, '12345678900', 2000);

      expect(consultarInadimplencia).toHaveBeenCalledTimes(1);
      expect(resultado).toBeDefined();
    });
  });

  // ==========================================
  // B - Testes de Consulta de Inadimplência
  // ==========================================

  describe('Consulta de inadimplência', () => {
    // Verifica o comportamento quando o cliente está inadimplente
    test('deve negar quando o cliente estiver inadimplente', () => {
      consultarInadimplencia.mockReturnValue(true);

      const resultado = solicitarCartao('Ana', 25, '12345678900', 2000);

      expect(resultado.modalidade).toBe('Não aprovado');
      expect(resultado.limite).toBe(0);
      expect(resultado.motivo).toBe('Cliente possui inadimplência');
    });

    // Verifica se o CPF recebido por solicitarCartao é repassado corretamente para a consulta
    test('deve submeter o CPF coreto para a consulta', () => {
      consultarInadimplencia.mockReturnValue(false);

      solicitarCartao('Ana', 25, '52998224725', 2000);

      expect(consultarInadimplencia).toHaveBeenCalledWith('52998224725');
    });

    // Garante que a inadimplência tem prioridade sobre a renda (mesmo acima de 5000)
    test('não deve aprovar cliente inadimplente mesmo com renda alta', () => {
      consultarInadimplencia.mockReturnValue(true);

      const resultado = solicitarCartao('Ana', 30, '12345678900', 10000);

      expect(resultado.modalidade).toBe('Não aprovado');
      expect(resultado.limite).toBe(0);
    });
  });

  // ==========================================
  // C - Testes de Análise de Renda
  // ==========================================

  describe('Análise de renda', () => {
    beforeEach(() => {
      // Para todos os testes deste bloco, assume-se que o cliente NÃO possui inadimplência
      consultarInadimplencia.mockReturnValue(false);
    });

    // Testa o limite imediatamente abaixo do mínimo exigido (1499)
    test('deve reprovar quando a renda for menor que 1500', () => {
      const resultado = solicitarCartao('Ana', 25, '12345678900', 1499);

      expect(resultado.modalidade).toBe('Não aprovado');
      expect(resultado.limite).toBe(0);
      expect(resultado.motivo).toBe('Renda insuficiente');
    });
    
    // Testa o limite inferior da modalidade Padrão (1500)
    test('deve aprovar Padrão quando a renda for exatemante 1500', () => {
      const resultado = solicitarCartao('Ana', 25, '12345678900', 1500);

      expect(resultado.modalidade).toBe('Padrão');
      expect(resultado.limite).toBe(1500);
    });

    // Testa o limite superior da modalidade Padrão (4999.99)
    test('deve aprovar Padrão quando a renda for 4999.99', () => {
      const resultado = solicitarCartao('Ana', 25, '12345678900', 4999.99);

      expect(resultado.modalidade).toBe('Padrão');
      expect(resultado.limite).toBe(1500);
    });

    // Testa o limite inferior da modalidade Premium (5000)
    test('deve aprovar Premium quando a renda for exatamente 5000', () => {
      const resultado = solicitarCartao('Ana', 25, '12345678900', 5000);

      expect(resultado.modalidade).toBe('Premium');
      expect(resultado.limite).toBe(10000);
    });

    // Testa um valor acima do limite mínimo da modalidade Premium
    test('deve aprovar Premium quando a renda for maior que 5000', () => {
      const resultado = solicitarCartao('Ana', 25, '12345678900', 8000);

      expect(resultado.modalidade).toBe('Premium');
      expect(resultado.limite).toBe(10000);
    });
  });


  // ==========================================
  // D - Testes do Formato de Retorno
  // ==========================================
  
  describe('Retorno da função', () => {

    // Valida se o objeto retornado possui todas as propriedades esperadas
    test('deve devolver um objeto com nome, modalidade, limite e motivo', () => {
      consultarInadimplencia.mockReturnValue(false);

      const resultado = solicitarCartao('Ana', 25, '12345678900', 2000);

      expect(resultado).toHaveProperty('nome');
      expect(resultado).toHaveProperty('modalidade');
      expect(resultado).toHaveProperty('limite');
      expect(resultado).toHaveProperty('motivo');
    });

    // Verifica se o .trim() está sendo aplicado corretamente ao nome do cliente
    test('deve remover espaços no começo e no fim do nome', () => {
      consultarInadimplencia.mockReturnValue(false);

      const resultado = solicitarCartao(
        '  Maria Silva  ',
        25,
        '12345678900',
        2000
      );

      expect(resultado.nome).toBe('Maria Silva');
    });
  });
});
