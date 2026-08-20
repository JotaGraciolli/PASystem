import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { LogOut, User, Users, Home, Search, Loader2 } from 'lucide-react'

interface Person {
  personId: string
  name: string | null
  socialName: string | null
  email: string | null
  phoneNumber: string | null
  diagnosedSince: number | null
}

interface Metrics {
  totalPeople: number
  totalFamilies: number
  totalAutisticPeople: number
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [email, setEmail] = useState<string | null>(null)

  const [metrics, setMetrics] = useState<Metrics>({
    totalPeople: 0,
    totalFamilies: 0,
    totalAutisticPeople: 0,
  })
  const [loadingMetrics, setLoadingMetrics] = useState(true)

  const [search, setSearch] = useState('')
  const [people, setPeople] = useState<Person[]>([])
  const [loadingPeople, setLoadingPeople] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error || !data.session) {
        navigate('/', { replace: true })
        return
      }
      setEmail(data.session.user.email ?? null)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        navigate('/', { replace: true })
      }
    })

    return () => {
      listener.subscription.unsubscribe()
    }
  }, [navigate])

  useEffect(() => {
    async function loadMetrics() {
      setLoadingMetrics(true)

      const [
        { count: totalPeople, error: peopleError },
        { count: totalFamilies, error: familiesError },
        { count: totalAutisticPeople, error: autisticError },
      ] = await Promise.all([
        supabase.from('People').select('*', { count: 'exact', head: true }),
        supabase.from('Home').select('*', { count: 'exact', head: true }),
        supabase
          .from('People')
          .select('*', { count: 'exact', head: true })
          .not('diagnosedSince', 'is', null),
      ])

      if (peopleError || familiesError || autisticError) {
        console.error('Erro ao carregar métricas:', {
          peopleError,
          familiesError,
          autisticError,
        })
      }

      setMetrics({
        totalPeople: totalPeople ?? 0,
        totalFamilies: totalFamilies ?? 0,
        totalAutisticPeople: totalAutisticPeople ?? 0,
      })
      setLoadingMetrics(false)
    }

    loadMetrics()
  }, [])

  useEffect(() => {
    if (!search.trim()) {
      return
    }

    const timeout = setTimeout(() => {
      async function searchPeople() {
        setLoadingPeople(true)
        const { data, error } = await supabase
          .from('People')
          .select('personId, name, socialName, email, phoneNumber, diagnosedSince')
          .ilike('name', `%${search.trim()}%`)
          .order('name', { ascending: true })
          .limit(20)

        if (error) {
          console.error('Erro ao buscar pessoas:', error)
        }

        setPeople((data as Person[]) ?? [])
        setLoadingPeople(false)
      }

      searchPeople()
    }, 300)

    return () => clearTimeout(timeout)
  }, [search])

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/', { replace: true })
  }

  const metricCards = [
    {
      label: 'Pessoas cadastradas',
      value: metrics.totalPeople,
      icon: Users,
      color: 'bg-brand-100 text-brand-600',
    },
    {
      label: 'Famílias atendidas',
      value: metrics.totalFamilies,
      icon: Home,
      color: 'bg-emerald-100 text-emerald-600',
    },
    {
      label: 'Pessoas autistas',
      value: metrics.totalAutisticPeople,
      icon: User,
      color: 'bg-amber-100 text-amber-600',
    },
  ]

  return (
    <div className="min-h-screen w-full bg-brand-50 p-4 sm:p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-brand-700">Dashboard</h1>
              <p className="text-slate-500 mt-1">Visão geral do PA System</p>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition"
            >
              <LogOut className="w-4 h-4" />
              Sair
            </button>
          </div>

          <div className="mt-6 flex items-center gap-4 p-4 bg-brand-50 rounded-xl">
            <div className="p-3 bg-brand-100 rounded-full">
              <User className="w-6 h-6 text-brand-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Usuário autenticado</p>
              <p className="text-base font-medium text-slate-800">{email || '...'}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {metricCards.map((card) => (
            <div
              key={card.label}
              className="bg-white rounded-2xl shadow-lg p-6 flex items-center gap-4"
            >
              <div className={`p-3 rounded-full ${card.color}`}>
                <card.icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-slate-500">{card.label}</p>
                <p className="text-3xl font-semibold text-slate-800">
                  {loadingMetrics ? (
                    <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
                  ) : (
                    card.value.toLocaleString('pt-BR')
                  )}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-brand-700 mb-4">
            Buscar pessoas
          </h2>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                const value = e.target.value
                setSearch(value)
                if (!value.trim()) {
                  setPeople([])
                }
              }}
              placeholder="Digite o nome de uma pessoa..."
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-brand-400 transition"
            />
          </div>

          <div className="mt-4">
            {loadingPeople ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
              </div>
            ) : people.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {people.map((person) => (
                  <li key={person.personId} className="py-3">
                    <p className="font-medium text-slate-800">
                      {person.name}
                      {person.socialName && (
                        <span className="text-sm font-normal text-slate-500 ml-2">
                          ({person.socialName})
                        </span>
                      )}
                    </p>
                    <div className="text-sm text-slate-500 flex flex-wrap gap-x-4 gap-y-1 mt-1">
                      {person.email && <span>{person.email}</span>}
                      {person.phoneNumber && <span>{person.phoneNumber}</span>}
                      {person.diagnosedSince && (
                        <span>Diagnóstico: {person.diagnosedSince}</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : search.trim() ? (
              <p className="text-center text-slate-500 py-8">
                Nenhuma pessoa encontrada com esse nome.
              </p>
            ) : (
              <p className="text-center text-slate-400 py-8">
                Comece a digitar para buscar pessoas cadastradas.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
