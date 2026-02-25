'use client';

import { useState, useEffect } from 'react';
import { User, Save, Download, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { useProfile } from '@/hooks/use-profile';
import { useAuth } from '@/hooks/use-auth';
import { BRAZILIAN_STATES } from '@fiscaliza/core';
import { api } from '@/lib/api';

export default function ProfilePage() {
  const { profile, isLoading, updateProfile } = useProfile();
  const { signOut } = useAuth();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [department, setDepartment] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setCity(profile.city);
      setState(profile.state);
      setDepartment(profile.department ?? '');
    }
  }, [profile]);

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      await updateProfile({
        name: name || undefined,
        city: city || undefined,
        state: (state as any) || undefined,
        department: department || undefined,
      });
      setMessage('Perfil atualizado com sucesso!');
    } catch {
      setMessage('Erro ao atualizar perfil.');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      const data = await api<any>('/profile/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fiscaliza-meus-dados-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Erro ao exportar dados.');
    }
  };

  const handleDelete = async () => {
    const confirmed = confirm(
      'ATENÇÃO: Esta ação é irreversível. Todos os seus dados, conversas e logs serão excluídos permanentemente. Deseja continuar?',
    );
    if (!confirmed) return;

    try {
      await api('/profile', { method: 'DELETE' });
      signOut();
    } catch {
      alert('Erro ao excluir conta.');
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <h1 className="mb-8 text-3xl font-bold text-foreground">Meu Perfil</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Informações Pessoais
          </CardTitle>
          <CardDescription>Esses dados são usados para filtrar a legislação relevante</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Email</label>
            <Input value={profile?.email ?? ''} disabled className="bg-muted" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Nome</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Estado</label>
              <Select value={state} onChange={(e) => setState(e.target.value)}>
                <option value="">Selecione...</option>
                {BRAZILIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Município</label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Departamento (opcional)</label>
            <Input value={department} onChange={(e) => setDepartment(e.target.value)} />
          </div>
          {message && (
            <p
              className={`text-sm ${message.includes('sucesso') ? 'text-green-600' : 'text-destructive'}`}
            >
              {message}
            </p>
          )}
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <Spinner size="sm" /> : <Save className="mr-2 h-4 w-4" />}
            Salvar Alterações
          </Button>
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Seus Dados (LGPD)</CardTitle>
          <CardDescription>
            Em conformidade com a Lei Geral de Proteção de Dados, você pode exportar ou excluir seus
            dados a qualquer momento.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-4">
          <Button variant="outline" onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" />
            Exportar Meus Dados
          </Button>
          <Button variant="destructive" onClick={handleDelete}>
            <Trash2 className="mr-2 h-4 w-4" />
            Excluir Minha Conta
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
