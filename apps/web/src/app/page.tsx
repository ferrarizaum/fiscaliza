'use client';

import Link from 'next/link';
import { MessageSquare, FileText, Shield, Scale } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LegalDisclaimer } from '@/components/legal-disclaimer';
import { useAuth } from '@/hooks/use-auth';

export default function HomePage() {
  const { isAuthenticated, isLoading, signIn } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <Scale className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold text-foreground">Fiscaliza Develop</span>
          </div>
          <div>
            {isLoading ? null : isAuthenticated ? (
              <Link href="/chat">
                <Button>Acessar Plataforma</Button>
              </Link>
            ) : (
              <Button onClick={signIn}>Entrar</Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-16">
        <section className="mb-20 text-center">
          <h1 className="mb-6 text-5xl font-bold tracking-tight text-foreground">
            Legislação Tributária
            <br />
            <span className="text-primary">ao Alcance de Todos</span>
          </h1>
          <p className="mx-auto mb-10 max-w-2xl text-lg text-muted-foreground">
            Plataforma de inteligência artificial para servidores públicos brasileiros consultarem e
            compreenderem a legislação tributária federal, estadual e municipal.
          </p>
          {!isAuthenticated && !isLoading && (
            <Button size="lg" onClick={signIn} className="text-lg px-8 py-3">
              Começar Agora
            </Button>
          )}
        </section>

        <section className="mb-20 grid gap-8 md:grid-cols-3">
          <Card>
            <CardHeader>
              <MessageSquare className="mb-2 h-10 w-10 text-primary" />
              <CardTitle>Consulta Inteligente</CardTitle>
              <CardDescription>
                Faça perguntas em linguagem natural sobre legislação tributária e receba respostas
                fundamentadas com citação das fontes legais.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <FileText className="mb-2 h-10 w-10 text-primary" />
              <CardTitle>Base Legal Atualizada</CardTitle>
              <CardDescription>
                Documentos legais indexados e categorizados por esfera (federal, estadual e
                municipal), sempre atualizados pela equipe administrativa.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <Shield className="mb-2 h-10 w-10 text-primary" />
              <CardTitle>Segurança e Conformidade</CardTitle>
              <CardDescription>
                Em conformidade com a LGPD, com registro de auditoria completo e controle de acesso
                baseado em função.
              </CardDescription>
            </CardHeader>
          </Card>
        </section>

        <LegalDisclaimer />

        <section className="rounded-2xl bg-muted p-12 text-center">
          <h2 className="mb-4 text-3xl font-bold text-foreground">
            Personalizado para sua localidade
          </h2>
          <p className="mx-auto max-w-xl text-muted-foreground">
            O sistema filtra automaticamente a legislação relevante com base no seu estado e
            município, priorizando as normas aplicáveis ao seu contexto de atuação.
          </p>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="mx-auto max-w-7xl px-6 text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Fiscaliza. Todos os direitos reservados.</p>
          <p className="mt-2">
            Este sistema é apenas informativo e não substitui orientação jurídica profissional.
          </p>
        </div>
      </footer>
    </div>
  );
}
