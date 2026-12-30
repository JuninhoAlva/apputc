# Controle de Cintos IRATA

App web para controle de retirada, uso e retorno de cintos de segurança (escala de 14 dias).

## Funcionalidades

- **Autenticação** de usuários (admin e operador)
- **Painel** com resumo: disponíveis, em uso, atenção, atrasados, total e retornos próximos
- **Controle** completo com filtros e status automático
- **Nova Cautela**: nome, matrícula, data de embarque e data de retirada
- Cálculo automático do desembarque previsto (14 dias)
- Registro de desembarque real
- Dados salvos no navegador (`localStorage`)

## Usuários padrão

| Usuário   | Senha         | Perfil        |
|-----------|---------------|---------------|
| admin     | admin123      | Administrador |
| operador  | operador123   | Operador      |

> Altere as senhas após o primeiro acesso (crie novos usuários pela aba Usuários e exclua os antigos se desejar).

## Estrutura de pastas

```
controle-cintos-irata/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── script.js
└── README.md
```

## Como usar no GitHub Pages

1. Crie um repositório no GitHub
2. Faça upload da pasta completa mantendo a estrutura acima
3. Vá em **Settings → Pages**
4. Em **Source**, escolha a branch `main` (ou `master`) e a pasta `/ (root)`
5. Aguarde alguns minutos e acesse a URL gerada

## Observações

- Os dados ficam apenas no navegador de quem usa. Para compartilhar dados entre máquinas, seria necessário um backend.
- Funciona offline após o primeiro carregamento.
- Recomendado para uso interno da equipe.
