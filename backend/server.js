const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Banco de dados simulado (adicionei os Zoroarks e alguns da sua imagem)
const bancoDePokemon = [
    { id: 1, name: 'Bulbasaur', type: 'Grama' },
    { id: 2, name: 'Hera-Sauro', type: 'Grama' },
    { id: 4, name: 'Charmander', type: 'Fogo' },
    { id: 7, name: 'Squirtle', type: 'Água' },
    { id: 571, name: 'Zoroark', type: 'Noturno', form: 'Normal' },
    { id: 5712, name: 'Zoroark de Hisui', type: 'Normal/Fantasma', form: 'Hisui' }
];

// Rota de busca atualizada para aceitar filtros
app.get('/api/pokemon', (req, res) => {
    const termoPesquisa = req.query.nome;

    if (termoPesquisa) {
        // Filtra os pokémon cujo nome contém o termo digitado (ignorando maiúsculas/minúsculas)
        const resultados = bancoDePokemon.filter(p => 
            p.name.toLowerCase().includes(termoPesquisa.toLowerCase())
        );
        return res.json(resultados);
    }

    // Se não pesquisar nada, devolve a lista inteira
    res.json(bancoDePokemon);
});

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});