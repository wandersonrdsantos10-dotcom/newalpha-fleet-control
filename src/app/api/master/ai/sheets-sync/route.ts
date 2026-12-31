import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json({
    sistema: 'NEWALPHA FLEET CONTROL',
    integracao: 'Google Sheets',
    status: 'API ativa',
  });
}

export async function POST(request: NextRequest) {
  try {
    // Confere a senha de integração
    const secret = request.headers.get('x-sheets-sync-secret');

    if (
      !process.env.SHEETS_SYNC_SECRET ||
      secret !== process.env.SHEETS_SYNC_SECRET
    ) {
      return NextResponse.json(
        { sucesso: false, mensagem: 'Acesso não autorizado.' },
        { status: 401 }
      );
    }

    // Confere as configurações do Supabase
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json(
        { sucesso: false, mensagem: 'Configuração do Supabase incompleta.' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const rows = body.rows;

    if (!Array.isArray(rows)) {
      return NextResponse.json(
        { sucesso: false, mensagem: 'Envie uma lista de linhas no campo rows.' },
        { status: 400 }
      );
    }

    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Usa o ID_NEWALPHA para evitar viagens duplicadas
    const uniqueRows = new Map<string, Record<string, unknown>>();

    for (const row of rows) {
      if (!row || typeof row !== 'object') continue;

      const id = String(
        row.ID_NEWALPHA ?? row.id_newalpha ?? ''
      ).trim();

      if (!id) continue;

      uniqueRows.set(id, row);
    }

    const imports = Array.from(uniqueRows.entries()).map(
      ([id, row]) => ({
        external_sheet_id: id,
        source_data: row,
        sync_status: 'PENDENTE',
        sync_error: null,
        updated_at: new Date().toISOString(),
      })
    );

    if (imports.length === 0) {
      return NextResponse.json({
        sucesso: true,
        recebidas: rows.length,
        importadas: 0,
        mensagem: 'Nenhuma linha com ID_NEWALPHA válido foi encontrada.',
      });
    }

    const { error } = await supabase
      .from('sheet_trip_imports')
      .upsert(imports, {
        onConflict: 'external_sheet_id',
      });

    if (error) {
      console.error('Erro ao receber planilha:', error.message);

      return NextResponse.json(
        {
          sucesso: false,
          mensagem: 'Erro ao salvar os dados recebidos.',
          detalhe: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      sucesso: true,
      recebidas: rows.length,
      importadas: imports.length,
      mensagem: 'Dados recebidos e armazenados com sucesso.',
    });
  } catch (error) {
    console.error('Erro na integração:', error);

    return NextResponse.json(
      { sucesso: false, mensagem: 'Erro interno na integração.' },
      { status: 500 }
    );
  }
}