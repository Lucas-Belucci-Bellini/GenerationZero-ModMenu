import { criarServidor } from './sessao.mjs'
const servidor = criarServidor()
servidor.listen(0,'127.0.0.1', () => console.log('http://127.0.0.1:' + servidor.address().port + '/'))
