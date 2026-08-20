import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { LogOut, User, Users, Home, Search, Loader2 } from 'lucide-react'

interface Person {
  personId: string
  name: string | null
  socialName: string | null
  email: string | null
  phoneNumber: string | null
  birthDate: string | null
  diagnosedSince: number | null
  isParentOrGuardian: boolean | null
}

interface RelatedPerson {
  personId: string
  name: string | null
  birthDate: string | null
}

interface RelationshipType {
  description: string | null
}

interface FamilyRelationship {
  personid1: string
  personId2: string
  relationshipTypeId: string
  relationshipType: RelationshipType
  person1: RelatedPerson
  person2: RelatedPerson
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
  const [relationshipsByPerson, setRelationshipsByPerson] = useState<
    Record<string, FamilyRelationship[]>
  >({})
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
          .select(
            'personId, name, socialName, email, phoneNumber, birthDate, diagnosedSince, isParentOrGuardian'
          )
          .ilike('name', `%${search.trim()}%`)
          .order('name', { ascending: true })
          .limit(20)

        if (error) {
          console.error('Erro ao buscar pessoas:', error)
          setPeople([])
          setRelationshipsByPerson({})
          setLoadingPeople(false)
          return
        }

        const foundPeople = (data as Person[]) ?? []
        setPeople(foundPeople)

        if (foundPeople.length > 0) {
          const ids = foundPeople.map((p) => p.personId)
          const { data: relationshipsData, error: relationshipsError } = await supabase
            .from('FamilyRelationships')
            .select(
              `
              personid1,
              personId2,
              relationshipTypeId,
              relationshipType:RelationshipTypes(description),
              person1:People!personid1(personId, name, birthDate),
              person2:People!personId2(personId, name, birthDate)
            `
            )
            .or(`personid1.in.(${ids.join(',')}),personId2.in.(${ids.join(',')})`)

          if (relationshipsError) {
            console.error('Erro ao buscar relacionamentos:', relationshipsError)
            setRelationshipsByPerson({})
          } else {
            const relationships = (relationshipsData as unknown as FamilyRelationship[]) ?? []
            const grouped: Record<string, FamilyRelationship[]> = {}
            for (const rel of relationships) {
              const idsInRel = [rel.personid1, rel.personId2]
              for (const personId of idsInRel) {
                if (!grouped[personId]) grouped[personId] = []
                grouped[personId].push(rel)
              }
            }
            setRelationshipsByPerson(grouped)
          }
        } else {
          setRelationshipsByPerson({})
        }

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

  function calculateAge(birthDate: string | null): number | null {
    if (!birthDate) return null
    const birth = new Date(birthDate)
    const today = new Date()
    let age = today.getFullYear() - birth.getFullYear()
    const monthDiff = today.getMonth() - birth.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--
    }
    return age >= 0 ? age : null
  }

  function getRelatedPeople(person: Person) {
    const relationships = relationshipsByPerson[person.personId] ?? []
    return relationships.map((rel) => {
      const isPerson1 = rel.personid1 === person.personId
      const otherPerson = isPerson1 ? rel.person2 : rel.person1
      return {
        relationshipType: rel.relationshipType.description,
        otherPerson,
      }
    })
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
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-slate-600">
            <div className="p-2 bg-white rounded-full shadow-sm">
              <User className="w-4 h-4 text-brand-600" />
            </div>
            <span className="hidden sm:inline">
              Logado como <span className="font-medium text-slate-800">{email || '...'}</span>
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 bg-white hover:bg-red-50 rounded-lg shadow-sm transition"
          >
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>

        <div>
          <h1 className="text-2xl font-semibold text-brand-700">Dashboard</h1>
          <p className="text-slate-500 mt-1">Visão geral do PA System</p>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {metricCards.map((card) => (
            <div
              key={card.label}
              className="bg-white rounded-2xl shadow-lg p-3 sm:p-6 flex items-center gap-2 sm:gap-4 min-w-0"
            >
              <div className={`p-2 sm:p-3 rounded-full shrink-0 ${card.color}`}>
                <card.icon className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-slate-500 leading-tight">{card.label}</p>
                <p className="text-2xl sm:text-3xl font-semibold text-slate-800">
                  {loadingMetrics ? (
                    <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin text-brand-500" />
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
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {people.map((person) => {
                  const age = calculateAge(person.birthDate)
                  const related = getRelatedPeople(person)
                  const isGuardian = !!person.isParentOrGuardian
                  return (
                    <Link
                      key={person.personId}
                      to={`/person/${person.personId}`}
                      className="block bg-slate-50 hover:bg-brand-50 rounded-xl p-4 border border-slate-100 transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 truncate">
                            {person.name || 'Sem nome'}
                          </p>
                          {person.socialName && (
                            <p className="text-sm text-slate-500 truncate">
                              {person.socialName}
                            </p>
                          )}
                        </div>
                        {age !== null && (
                          <span className="text-sm text-slate-600 whitespace-nowrap">
                            {age} anos
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {person.diagnosedSince !== null && (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-brand-100 text-brand-700">
                            Autista
                          </span>
                        )}
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-700">
                          {isGuardian ? 'Responsável' : 'Dependente'}
                        </span>
                      </div>

                      {related.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-slate-200">
                          <p className="text-xs font-medium text-slate-500 mb-2">
                            {isGuardian ? 'Dependentes' : 'Responsável'}
                          </p>
                          <ul className="space-y-2">
                            {related.map(({ relationshipType, otherPerson }, index) => {
                              const otherAge = calculateAge(otherPerson.birthDate)
                              return (
                                <li
                                  key={`${otherPerson.personId}-${index}`}
                                  className="text-sm text-slate-700"
                                >
                                  <span className="font-medium">
                                    {otherPerson.name || 'Sem nome'}
                                  </span>
                                  {otherAge !== null && (
                                    <span className="text-slate-500 ml-1">({otherAge} anos)</span>
                                  )}
                                  {!isGuardian && relationshipType && (
                                    <span className="text-slate-400 ml-1">— {relationshipType}</span>
                                  )}
                                </li>
                              )
                            })}
                          </ul>
                        </div>
                      )}
                    </Link>
                  )
                })}
              </div>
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
