import mysql from 'mysql2/promise';

async function updateProposalNumbers() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL);
  
  try {
    // Buscar todas as propostas sem número, ordenadas por data de criação
    const [proposals] = await connection.execute(
      'SELECT id FROM proposals WHERE proposalNumber IS NULL ORDER BY createdAt ASC'
    );
    
    console.log(`Encontradas ${proposals.length} propostas sem número`);
    
    // Obter o maior número existente
    const [maxResult] = await connection.execute(
      'SELECT COALESCE(MAX(proposalNumber), 0) as maxNum FROM proposals'
    );
    let nextNumber = maxResult[0].maxNum + 1;
    
    // Atualizar cada proposta com um número sequencial
    for (const proposal of proposals) {
      await connection.execute(
        'UPDATE proposals SET proposalNumber = ? WHERE id = ?',
        [nextNumber, proposal.id]
      );
      console.log(`Proposta ID ${proposal.id} -> #${nextNumber}`);
      nextNumber++;
    }
    
    console.log('Atualização concluída!');
  } finally {
    await connection.end();
  }
}

updateProposalNumbers().catch(console.error);
