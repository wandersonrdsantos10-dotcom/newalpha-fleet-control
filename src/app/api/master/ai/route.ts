import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase-server';
export async function POST(){
 const supabase=await createServerSupabase();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user) return NextResponse.json({error:'Não autenticado'},{status:401});
 const {data:profile}=await supabase.from('profiles').select('role,active').eq('id',user.id).single();
 if(!profile?.active || profile.role!=='MASTER') return NextResponse.json({error:'Acesso restrito ao MASTER'},{status:403});
 if(!process.env.OPENAI_API_KEY) return NextResponse.json({error:'Integração de IA ainda não configurada'},{status:503});
 return NextResponse.json({error:'Endpoint protegido criado; fluxo de propostas e aprovação será implementado na etapa de IA.'},{status:501});
}
