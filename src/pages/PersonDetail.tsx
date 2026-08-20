import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import {
  ArrowLeft,
  Loader2,
  MapPin,
  User,
  Calendar,
  Phone,
  Mail,
  Home,
  Users,
  ChevronRight,
  Mars,
  Venus,
} from 'lucide-react'

interface Person {
  personId: string
  name: string | null
  socialName: string | null
  email: string | null
  phoneNumber: string | null
  birthDate: string | null
  gender: string | null
  pronoums: string | null
  cpf: string | null
  workTitle: string | null
  maritalStatus: string | null
  isIndependent: boolean | null
  isParentOrGuardian: boolean | null
  guardianId: string | null
  diagnosedSince: number | null
  foodSelectivity: string | null
  concedesImageRights: boolean | null
}

interface HomeData {
  homeId: string
  cycleId: string | null
  country: string | null
  region: string | null
  state: string | null
  city: string | null
  neighbourhood: string | null
  streetName: string | null
  number: string | null
  complement: string | null
  zipCode: string | null
  peopleLiving: number | null
  autisticPeopleLiving: number | null
}

interface GuardianInfo {
  personId: string
  name: string | null
}

interface EducationDetail {
  EducationId: string
  cycleId: string | null
  schoolId: string | null
  schoolDegree: string | null
  schoolPeriod: string | null
  educationYear: string | null
  usesSchoolBus: string | null
  hasMonitorCitationOnCIDReport: string | null
  hasMonitorAtSchoolClassHelpingTheTeatcher: string | null
  relationshipWithTeacherOrMonitorEvaluation: number | null
  relationshipBetweenFamilyAndSchoolEvaluation: number | null
  IntegrationAtSchoolEvaluation: number | null
  sugestion: string | null
}

interface HealthDetail {
  healthDetailId: string
  cycleId: string | null
  healthcareUsedMethod: string | null
  foodAllergies: string | null
  medicationAllergies: string | null
  congenitalDiseases: string | null
  additionalInformations: string | null
  healthProfessionalNeeds: HealthProfessionalNeed[] | null
}

interface CIDRecord {
  CIDId: string
  healthDetailId: string
  description: string | null
  report: string | null
  reportDate: string | null
}

interface HealthProfessionalNeed {
  healthProfessionalNeedid: string
  HealthDetailsId?: string
  healthDetailId?: string
  professionalSpeciality: string | null
  situation: string | null
}

interface SocialAssistance {
  socialAssistanceId: string
  cycleId: string | null
  hasCIPTEA: string | null
  hasFreePass: string | null
  hasSpecialParkingId: string | null
  usesDipers: string | null
  familySpecialNeeds: string | null
  TEAAsMainCID: string | null
  hasCadUni: string | null
  hasBPCLOAS: string | null
  hasTEAReport: string | null
  medicationTaken: string | null
}

interface Medication {
  medicationTakenId: string
  socialAssistanceId: string
  name: string | null
}

interface OptInRecord {
  optInId: string
  cycleId: string | null
  IWantToBeInWhatsAppGroup: boolean | null
  IWantToReceiveEventsCommunication: boolean | null
  truthOath: boolean | null
}

interface Cycle {
  CycleId: string
  isActive: boolean | null
}

type TabId = 'personal' | 'education' | 'health' | 'social' | 'others'

const tabs: { id: TabId; label: string }[] = [
  { id: 'personal', label: 'Dados Pessoais' },
  { id: 'education', label: 'Educação' },
  { id: 'health', label: 'Saúde' },
  { id: 'social', label: 'Assistência Social' },
  { id: 'others', label: 'Outros' },
]

function calculateAge(birthDate: string | null): number | null {
  if (!birthDate) return null
  const [year, month, day] = birthDate.split('-').map(Number)
  if (!year || !month || !day) return null
  const birth = new Date(year, month - 1, day)
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--
  }
  return age >= 0 ? age : null
}

function formatDate(date: string | null): string {
  if (!date) return '—'
  const [year, month, day] = date.split('-')
  if (!year || !month || !day) return date
  return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`
}

function formatBoolean(value: boolean | null): string {
  if (value === null || value === undefined) return '—'
  return value ? 'Sim' : 'Não'
}

function filterActiveByCycle<T extends { cycleId: string | null }>(
  records: T[],
  activeCycleIds: Set<string>
): T[] {
  const activeRecords = records.filter((record) => record.cycleId && activeCycleIds.has(record.cycleId))
  return activeRecords.length > 0 ? [activeRecords[0]] : []
}

function getGenderIcon(gender: string | null) {
  if (!gender) return null
  const normalized = gender.trim().toLowerCase()
  if (normalized === 'masculino' || normalized === 'm') {
    return <Mars className="w-4 h-4 text-blue-500" />
  }
  if (normalized === 'feminino' || normalized === 'f') {
    return <Venus className="w-4 h-4 text-pink-500" />
  }
  return null
}

function formatAddress(home: HomeData): string {
  const parts = [
    home.streetName,
    home.number,
    home.complement,
    home.neighbourhood,
    home.city && home.state ? `${home.city} - ${home.state}` : home.city || home.state,
  ].filter(Boolean)

  const address = parts.join(', ')
  const cep = home.zipCode ? `CEP: ${home.zipCode}` : ''

  return [address, cep].filter(Boolean).join(', ')
}

function ageAtDiagnosis(birthDate: string | null, diagnosedSince: number | null): number | null {
  if (!birthDate || !diagnosedSince) return null
  const [year] = birthDate.split('-')
  if (!year) return null
  return diagnosedSince - Number(year)
}

export default function PersonDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [person, setPerson] = useState<Person | null>(null)
  const [home, setHome] = useState<HomeData | null>(null)
  const [guardian, setGuardian] = useState<GuardianInfo | null>(null)
  const [activeTab, setActiveTab] = useState<TabId>('personal')

  const [dependents, setDependents] = useState<Person[]>([])
  const [education, setEducation] = useState<EducationDetail[]>([])
  const [health, setHealth] = useState<HealthDetail[]>([])
  const [social, setSocial] = useState<SocialAssistance[]>([])
  const [optIn, setOptIn] = useState<OptInRecord[]>([])
  const [schoolMap, setSchoolMap] = useState<Record<string, string>>({})
  const [cidsByHealthDetail, setCidsByHealthDetail] = useState<Record<string, CIDRecord[]>>({})
  const [medicationsBySocialAssistance, setMedicationsBySocialAssistance] = useState<
    Record<string, Medication[]>
  >({})

  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) {
      navigate('/dashboard', { replace: true })
      return
    }

    async function loadData() {
      setLoading(true)

      const { data: personData, error: personError } = await supabase
        .from('People')
        .select('*')
        .eq('personId', id)
        .single()

      if (personError || !personData) {
        console.error('Erro ao carregar pessoa:', personError)
        navigate('/dashboard', { replace: true })
        return
      }

      const loadedPerson = personData as Person
      setPerson(loadedPerson)

      const [
        { data: guardianData },
        { data: dependentsData },
        { data: educationData },
        { data: healthData },
        { data: socialData },
        { data: optInData },
        { data: schoolsData },
        { data: cyclesData },
      ] = await Promise.all([
        loadedPerson.guardianId
          ? supabase
              .from('People')
              .select('personId, name')
              .eq('personId', loadedPerson.guardianId)
              .single()
          : Promise.resolve({ data: null }),
        supabase.from('People').select('*').eq('guardianId', id),
        supabase
          .from('EducationDetails')
          .select(
            'EducationId, cycleId, schoolId, schoolDegree, schoolPeriod, educationYear, usesSchoolBus, hasMonitorCitationOnCIDReport, hasMonitorAtSchoolClassHelpingTheTeatcher, relationshipWithTeacherOrMonitorEvaluation, relationshipBetweenFamilyAndSchoolEvaluation, IntegrationAtSchoolEvaluation, sugestion'
          )
          .eq('personId', id),
        supabase
          .from('HealthDetails')
          .select(
            'healthDetailId, cycleId, healthcareUsedMethod, foodAllergies, medicationAllergies, congenitalDiseases, additionalInformations, healthProfessionalNeeds!HealthDetailsId(healthProfessionalNeedid, professionalSpeciality, situation)'
          )
          .eq('personId', id),
        supabase
          .from('SocialAssistance')
          .select(
            'socialAssistanceId, cycleId, hasCIPTEA, hasFreePass, hasSpecialParkingId, usesDipers, familySpecialNeeds, TEAAsMainCID, hasCadUni, hasBPCLOAS, hasTEAReport, medicationTaken'
          )
          .eq('personId', id),
        supabase
          .from('OptIn')
          .select('optInId, cycleId, IWantToBeInWhatsAppGroup, IWantToReceiveEventsCommunication, truthOath')
          .eq('personId', id),
        supabase.from('Schools').select('schoolid, schoolName'),
        supabase.from('Cycles').select('CycleId, isActive'),
      ])

      const schools = (schoolsData as { schoolid: string; schoolName: string | null }[]) ?? []
      const mappedSchools: Record<string, string> = {}
      for (const school of schools) {
        mappedSchools[school.schoolid] = school.schoolName || 'Escola sem nome'
      }

      const cycles = (cyclesData as Cycle[]) ?? []
      const activeCycleIds = new Set(cycles.filter((c) => c.isActive).map((c) => c.CycleId))

      const { data: ownHomeData } = await supabase.from('Home').select('*').eq('personId', id)
      const ownHome = filterActiveByCycle((ownHomeData as HomeData[]) ?? [], activeCycleIds)[0]
      const guardianHome = loadedPerson.guardianId
        ? filterActiveByCycle(
            (
              (await supabase.from('Home').select('*').eq('personId', loadedPerson.guardianId))
                .data as HomeData[]
            ) ?? [],
            activeCycleIds
          )[0]
        : null

      setHome(ownHome ?? guardianHome ?? null)
      setGuardian((guardianData as GuardianInfo) ?? null)
      setDependents((dependentsData as Person[]) ?? [])
      setEducation(filterActiveByCycle((educationData as EducationDetail[]) ?? [], activeCycleIds))
      const healthRecords = filterActiveByCycle((healthData as HealthDetail[]) ?? [], activeCycleIds)
      setHealth(healthRecords)
      const socialRecords = filterActiveByCycle((socialData as SocialAssistance[]) ?? [], activeCycleIds)
      setSocial(socialRecords)
      setOptIn(filterActiveByCycle((optInData as OptInRecord[]) ?? [], activeCycleIds))
      setSchoolMap(mappedSchools)

      if (socialRecords.length > 0) {
        const socialIds = socialRecords.map((s) => s.socialAssistanceId)
        const { data: medicationsData } = await supabase
          .from('MedicationsTaken')
          .select('medicationTakenId, socialAssistanceId, name')
          .in('socialAssistanceId', socialIds)

        const groupedMedications: Record<string, Medication[]> = {}
        for (const medication of (medicationsData as Medication[]) ?? []) {
          if (!groupedMedications[medication.socialAssistanceId]) {
            groupedMedications[medication.socialAssistanceId] = []
          }
          groupedMedications[medication.socialAssistanceId].push(medication)
        }
        setMedicationsBySocialAssistance(groupedMedications)
      } else {
        setMedicationsBySocialAssistance({})
      }

      if (healthRecords.length > 0) {
        const healthIds = healthRecords.map((h) => h.healthDetailId)
        const { data: cidsData } = await supabase
          .from('CIDs')
          .select('CIDId, healthDetailId, description, report, reportDate')
          .in('healthDetailId', healthIds)

        const groupedCids: Record<string, CIDRecord[]> = {}
        for (const cid of (cidsData as CIDRecord[]) ?? []) {
          if (!groupedCids[cid.healthDetailId]) groupedCids[cid.healthDetailId] = []
          groupedCids[cid.healthDetailId].push(cid)
        }
        setCidsByHealthDetail(groupedCids)
      } else {
        setCidsByHealthDetail({})
      }

      setLoading(false)
    }

    loadData()
  }, [id, navigate])

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-brand-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
      </div>
    )
  }

  if (!person) {
    return null
  }

  const age = calculateAge(person.birthDate)
  const isGuardian = !!person.isParentOrGuardian

  function isFilled(value: unknown): boolean {
    if (value === null || value === undefined) return false
    if (typeof value === 'string') return value.trim().length > 0
    if (typeof value === 'boolean') return true
    if (typeof value === 'number') return true
    return false
  }

  const hasEducation = education.some((record) =>
    Object.entries(record).some(([key, value]) => key !== 'EducationId' && isFilled(value))
  )

  const hasHealth = health.some((record) =>
    Object.entries(record).some(([key, value]) => key !== 'healthDetailId' && isFilled(value))
  )

  const hasSocial = social.some((record) =>
    Object.entries(record).some(([key, value]) => key !== 'socialAssistanceId' && isFilled(value))
  )

  const hasOptIn = optIn.some((record) =>
    Object.entries(record).some(([key, value]) => key !== 'optInId' && isFilled(value))
  )

  const visibleTabs = tabs.filter((tab) => {
    if (tab.id === 'personal') return true
    if (tab.id === 'education') return hasEducation
    if (tab.id === 'health') return hasHealth
    if (tab.id === 'social') return hasSocial
    if (tab.id === 'others') return hasOptIn
    return false
  })

  const currentTab = visibleTabs.some((tab) => tab.id === activeTab) ? activeTab : 'personal'

  return (
    <div className="min-h-screen w-full bg-brand-50 p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="sticky top-0 z-10 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 px-4 sm:px-6 pt-4 sm:pt-6 pb-0 bg-brand-50 space-y-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Link to="/dashboard" className="hover:text-brand-600 transition">
              Dashboard
            </Link>
            {guardian && (
              <>
                <ChevronRight className="w-4 h-4" />
                <Link
                  to={`/person/${guardian.personId}`}
                  className="hover:text-brand-600 transition"
                >
                  Responsável: {guardian.name || 'Sem nome'}
                </Link>
              </>
            )}
            <ChevronRight className="w-4 h-4" />
            <span className="text-slate-800 font-medium truncate">
              {person.name || 'Sem nome'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <h1 className="text-2xl font-semibold text-brand-700">
              {person.name || 'Sem nome'}
            </h1>
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-brand-700 bg-white hover:bg-brand-50 rounded-lg shadow-sm transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </button>
          </div>

          {visibleTabs.length > 1 && (
            <div className="flex gap-1 overflow-x-auto pb-2 -mx-1 px-1">
              {visibleTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`whitespace-nowrap px-4 py-2 text-sm font-medium rounded-t-lg transition ${
                    currentTab === tab.id
                      ? 'bg-white text-brand-700 shadow-sm border-t border-x border-slate-200'
                      : 'text-slate-600 hover:text-brand-700 hover:bg-brand-100/50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {currentTab === 'personal' && (
          <PersonalTab person={person} age={age} home={home} isGuardian={isGuardian} dependents={dependents} />
        )}
        {currentTab === 'education' && <EducationTab records={education} schoolMap={schoolMap} />}
        {currentTab === 'health' && <HealthTab records={health} cidsByHealthDetail={cidsByHealthDetail} />}
        {currentTab === 'social' && <SocialTab records={social} medicationsBySocialAssistance={medicationsBySocialAssistance} />}
        {currentTab === 'others' && <OthersTab records={optIn} />}
      </div>
    </div>
  )
}

function PersonalTab({
  person,
  age,
  home,
  isGuardian,
  dependents,
}: {
  person: Person
  age: number | null
  home: HomeData | null
  isGuardian: boolean
  dependents: Person[]
}) {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
        <div className="flex items-center gap-4 mb-6">
          <div className="p-3 bg-brand-100 rounded-full">
            <User className="w-6 h-6 text-brand-600" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg font-medium text-slate-800">
                {person.name || 'Sem nome'}
              </span>
              {age !== null && (
                <span className="inline-flex items-center gap-1 text-base font-normal text-slate-500">
                  {getGenderIcon(person.gender)}
                  {age} anos
                </span>
              )}
            </div>
            {person.socialName && (
              <p className="text-sm text-slate-500">{person.socialName}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InfoItem icon={Mail} label="E-mail" value={person.email} />
          <InfoItem icon={Phone} label="Telefone" value={person.phoneNumber} />
          <InfoItem
            icon={Calendar}
            label="Data de nascimento"
            value={formatDate(person.birthDate)}
          />
          <InfoItem icon={User} label="Pronomes" value={person.pronoums} />
          <InfoItem icon={User} label="CPF" value={person.cpf} />
          <InfoItem icon={User} label="Título profissional" value={person.workTitle} />
          <InfoItem icon={User} label="Estado civil" value={person.maritalStatus} />
          <InfoItem
            icon={User}
            label="Independente"
            value={formatBoolean(person.isIndependent)}
          />
          <InfoItem
            icon={User}
            label="Seletividade alimentar"
            value={person.foodSelectivity}
          />
          {person.diagnosedSince !== null && (
            <InfoItem
              icon={Calendar}
              label="Diagnosticado desde"
              value={`${person.diagnosedSince} (${ageAtDiagnosis(person.birthDate, person.diagnosedSince) ?? '?'} anos)`}
            />
          )}
        </div>
      </div>

      {home && (
        <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-emerald-100 rounded-full">
              <Home className="w-6 h-6 text-emerald-600" />
            </div>
            <h2 className="text-lg font-semibold text-brand-700">Endereço</h2>
          </div>

          <div className="space-y-4">
            <InfoItem icon={MapPin} label="Endereço" value={formatAddress(home)} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InfoItem
                icon={Users}
                label="Pessoas morando no lar"
                value={home.peopleLiving?.toString() ?? null}
              />
              <InfoItem
                icon={Users}
                label="Pessoas autistas no lar"
                value={home.autisticPeopleLiving?.toString() ?? null}
              />
            </div>
          </div>
        </div>
      )}

      {isGuardian && dependents.length > 0 && (
        <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-amber-100 rounded-full">
              <Users className="w-6 h-6 text-amber-600" />
            </div>
            <h2 className="text-lg font-semibold text-brand-700">Dependentes</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {dependents.map((dependent) => {
              const dependentAge = calculateAge(dependent.birthDate)
              return (
                <Link
                  key={dependent.personId}
                  to={`/person/${dependent.personId}`}
                  className="bg-slate-50 hover:bg-brand-50 rounded-xl p-4 border border-slate-100 transition"
                >
                  <p className="font-medium text-slate-800 truncate">
                    {dependent.name || 'Sem nome'}
                  </p>
                  {dependentAge !== null && (
                    <p className="text-sm text-slate-500 mt-1">{dependentAge} anos</p>
                  )}
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function EducationTab({
  records,
  schoolMap,
}: {
  records: EducationDetail[]
  schoolMap: Record<string, string>
}) {
  if (records.length === 0) {
    return <EmptyState message="Nenhum registro educacional encontrado." />
  }

  return (
    <div className="space-y-4">
      {records.map((record) => (
        <div key={record.EducationId} className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
          <h3 className="text-lg font-semibold text-brand-700 mb-4">Educação</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InfoItem
              icon={User}
              label="Escola"
              value={record.schoolId ? schoolMap[record.schoolId] ?? null : null}
            />
            <InfoItem icon={User} label="Grau escolar" value={record.schoolDegree} />
            <InfoItem icon={User} label="Período escolar" value={record.schoolPeriod} />
            <InfoItem icon={Calendar} label="Ano letivo" value={record.educationYear} />
            <InfoItem icon={User} label="Usa transporte escolar" value={record.usesSchoolBus} />
            <InfoItem
              icon={User}
              label="Citação de monitor no laudo CID"
              value={record.hasMonitorCitationOnCIDReport}
            />
            <InfoItem
              icon={User}
              label="Monitor auxiliando na sala"
              value={record.hasMonitorAtSchoolClassHelpingTheTeatcher}
            />
            <Rating
              icon={User}
              label="Avaliação do relacionamento com professor/monitor"
              value={record.relationshipWithTeacherOrMonitorEvaluation}
            />
            <Rating
              icon={User}
              label="Avaliação família-escola"
              value={record.relationshipBetweenFamilyAndSchoolEvaluation}
            />
            <Rating
              icon={User}
              label="Avaliação da integração escolar"
              value={record.IntegrationAtSchoolEvaluation}
            />
            <InfoItem icon={User} label="Sugestão" value={record.sugestion} />
          </div>
        </div>
      ))}
    </div>
  )
}

function HealthTab({
  records,
  cidsByHealthDetail,
}: {
  records: HealthDetail[]
  cidsByHealthDetail: Record<string, CIDRecord[]>
}) {
  if (records.length === 0) {
    return <EmptyState message="Nenhum registro de saúde encontrado." />
  }

  return (
    <div className="space-y-4">
      {records.map((record) => {
        const cids = cidsByHealthDetail[record.healthDetailId] ?? []
        const needs = record.healthProfessionalNeeds ?? []

        return (
          <div key={record.healthDetailId} className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
            <h3 className="text-lg font-semibold text-brand-700 mb-4">Saúde</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InfoItem
                icon={User}
                label="Método de atendimento à saúde"
                value={record.healthcareUsedMethod}
              />
              <InfoItem icon={User} label="Alergias alimentares" value={record.foodAllergies} />
              <InfoItem
                icon={User}
                label="Alergias a medicamentos"
                value={record.medicationAllergies}
              />
              <InfoItem icon={User} label="Doenças congênitas" value={record.congenitalDiseases} />
              <InfoItem
                icon={User}
                label="Informações adicionais"
                value={record.additionalInformations}
              />
            </div>

            {cids.length > 0 && (
              <div className="mt-6 pt-6 border-t border-slate-100">
                <h4 className="text-sm font-medium text-slate-700 mb-3">CIDs</h4>
                <ul className="space-y-3">
                  {cids.map((cid) => (
                    <li key={cid.CIDId} className="bg-slate-50 rounded-lg p-3">
                      <p className="text-sm font-medium text-slate-800">
                        {cid.description || 'CID sem descrição'}
                      </p>
                      {cid.report && (
                        <p className="text-sm text-slate-500 mt-1">{cid.report}</p>
                      )}
                      {cid.reportDate && (
                        <p className="text-xs text-slate-400 mt-1">
                          {formatDate(cid.reportDate)}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {needs.length > 0 && (
              <div className="mt-6 pt-6 border-t border-slate-100">
                <h4 className="text-sm font-medium text-slate-700 mb-3">
                  Necessidades de profissionais de saúde
                </h4>
                <ul className="space-y-3">
                  {needs.map((need) => (
                    <li key={need.healthProfessionalNeedid} className="bg-slate-50 rounded-lg p-3">
                      <p className="text-sm font-medium text-slate-800">
                        {need.professionalSpeciality || 'Especialidade não informada'}
                      </p>
                      {need.situation && (
                        <p className="text-sm text-slate-500 mt-1">{need.situation}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function SocialTab({
  records,
  medicationsBySocialAssistance,
}: {
  records: SocialAssistance[]
  medicationsBySocialAssistance: Record<string, Medication[]>
}) {
  if (records.length === 0) {
    return <EmptyState message="Nenhum registro de assistência social encontrado." />
  }

  return (
    <div className="space-y-4">
      {records.map((record) => {
        const medications = medicationsBySocialAssistance[record.socialAssistanceId] ?? []

        return (
          <div
            key={record.socialAssistanceId}
            className="bg-white rounded-2xl shadow-lg p-6 sm:p-8"
          >
            <h3 className="text-lg font-semibold text-brand-700 mb-4">Assistência Social</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InfoItem icon={User} label="Possui CIPTEA" value={record.hasCIPTEA} />
              <InfoItem icon={User} label="Possui passe livre" value={record.hasFreePass} />
              <InfoItem
                icon={User}
                label="Possui id. estacionamento especial"
                value={record.hasSpecialParkingId}
              />
              <InfoItem icon={User} label="Usa fraldas" value={record.usesDipers} />
              <InfoItem
                icon={User}
                label="Necessidades especiais da família"
                value={record.familySpecialNeeds}
              />
              <InfoItem icon={User} label="TEA como CID principal" value={record.TEAAsMainCID} />
              <InfoItem icon={User} label="Possui CadÚnico" value={record.hasCadUni} />
              <InfoItem icon={User} label="Possui BPC/LOAS" value={record.hasBPCLOAS} />
              <InfoItem icon={User} label="Possui laudo TEA" value={record.hasTEAReport} />
              <InfoItem icon={User} label="Medicação" value={record.medicationTaken} />
            </div>

            {medications.length > 0 && (
              <div className="mt-6 pt-6 border-t border-slate-100">
                <h4 className="text-sm font-medium text-slate-700 mb-3">Medicamentos que usa</h4>
                <ul className="space-y-2">
                  {medications.map((medication) => (
                    <li
                      key={medication.medicationTakenId}
                      className="bg-slate-50 rounded-lg p-3 text-sm text-slate-800"
                    >
                      {medication.name || 'Medicação sem nome'}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function OthersTab({ records }: { records: OptInRecord[] }) {
  if (records.length === 0) {
    return <EmptyState message="Nenhum registro encontrado." />
  }

  return (
    <div className="space-y-4">
      {records.map((record) => (
        <div key={record.optInId} className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
          <h3 className="text-lg font-semibold text-brand-700 mb-4">Outros</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InfoItem
              icon={User}
              label="Quer entrar no grupo de WhatsApp"
              value={formatBoolean(record.IWantToBeInWhatsAppGroup)}
            />
            <InfoItem
              icon={User}
              label="Quer receber comunicação de eventos"
              value={formatBoolean(record.IWantToReceiveEventsCommunication)}
            />
            <InfoItem
              icon={User}
              label="Termo de veracidade"
              value={formatBoolean(record.truthOath)}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
      <p className="text-slate-500">{message}</p>
    </div>
  )
}

function Rating({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType
  label: string
  value: number | null
}) {
  if (value === null || value === undefined) return null
  const normalized = Math.max(0, Math.min(5, Math.round(value)))

  return (
    <div className="flex items-start gap-3">
      <Icon className="w-5 h-5 text-brand-500 mt-0.5 shrink-0" />
      <div>
        <p className="text-xs text-slate-500 mb-1.5">{label}</p>
        <div className="flex gap-1">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className={`w-10 h-4 rounded ${
                index < normalized ? 'bg-sky-700' : 'bg-white border border-slate-300'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function InfoItem({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType
  label: string
  value: string | null
}) {
  if (value === null || value === '' || value === '—') return null

  return (
    <div className="flex items-start gap-3">
      <Icon className="w-5 h-5 text-brand-500 mt-0.5 shrink-0" />
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-sm font-medium text-slate-800">{value}</p>
      </div>
    </div>
  )
}
