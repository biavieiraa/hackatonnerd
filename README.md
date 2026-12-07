# Alô Cidade — Zeladoria inteligente

MVP para hackathon. Node 20+, Gemini multimodal, ferramentas reais, Firestore opcional e Leaflet com atualização SSE.

## Executar no Windows (PowerShell)
Abra a pasta extraída no VS Code e execute:

```powershell
npm install
Copy-Item .env.example .env
```
Abra `.env`, cole sua chave de https://aistudio.google.com/apikey em GEMINI_API_KEY e escolha um modelo Flash disponível na sua conta em GEMINI_MODEL (o padrão é gemini-3.5-flash). Execute `npm run dev` e abra http://localhost:3000.

## Firebase (opcional para rodar, recomendado para o pitch)
1. https://console.firebase.google.com/ → crie projeto → Firestore Database → criar banco.
2. Configurações do projeto → Contas de serviço → gerar nova chave privada. Guarde como `serviceAccountKey.json` na raiz do projeto.
3. No `.env`, descomente `GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json`. Reinicie o servidor. A coleção `ocorrencias` será criada na primeira escrita.
4. Nunca publique o arquivo de credenciais nem .env. Sem Firebase, ocorrências são gravadas realmente em `ocorrencias.json`.

## Demonstração
- Use uma imagem sem dados pessoais, de um buraco ou poste caído, e um relato de exemplo.
- Preencha bairro e clique no ponto do mapa correspondente. A localização nunca é inventada pela IA.
- Clique em analisar. Abra as caixas de Function Calling para mostrar consulta e escrita real. O pino muda de cor conforme gravidade.
- Abra outra aba: ambas recebem atualizações ao vivo. Repita mesma categoria e ponto para mostrar prevenção de duplicidade (80 m).
- Teste foto sem problema urbano: o agente deve recusar ou pedir informações.

## Limitações
Protótipo local sem autenticação, não integrado à prefeitura. Não exponha na internet sem autenticação, limitação de requisições e revisão de privacidade. A foto é enviada ao Gemini, mas não é salva no banco. O agente faz triagem preliminar, não autenticação de imagens ou avaliação profissional. Secretarias são áreas sugeridas, não encaminhamentos oficiais. Coordenadas são escolhidas pelo cidadão; não há geocodificação automática. O controle de concorrência de duplicidades é por processo de servidor. Mapa necessita internet. Nenhum serviço de emergência é acionado automaticamente.

## Link do projeto
https://alocidade.onrender.com/
