
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';

export async function POST() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role, active')
      .eq('id', user.id)
      .single();

    if (
      profileError ||
      !profile?.active ||
      profile.role !== 'MASTER'
    ) {
      return NextResponse.json(
        { error: 'Acesso restrito ao MASTER' },
        { status: 403 }
      );
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'Integração de IA ainda não configurada' },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error: 'Endpoint protegido criado; fluxo de propostas e aprovação será implementado na etapa de IA.',
      },
      { status: 501 }
    );
  } catch (error) {
    console.error('Erro na API MASTER AI:', error);

    return NextResponse.json(
      { error: 'Erro interno no servidor' },
      { status: 500 }
    );
  }
}
