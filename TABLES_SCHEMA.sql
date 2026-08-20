-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.Cycles (
  CycleId uuid NOT NULL DEFAULT gen_random_uuid(),
  createdAt timestamp with time zone NOT NULL DEFAULT now(),
  description text,
  isActive boolean,
  CONSTRAINT Cycles_pkey PRIMARY KEY (CycleId)
);
CREATE TABLE public.EducationDetails (
  EducationId uuid NOT NULL DEFAULT gen_random_uuid(),
  cycleId uuid,
  schoolId uuid,
  educationYear text,
  usesSchoolBus text,
  hasMonitorCitationOnCIDReport text,
  hasMonitorAtSchoolClassHelpingTheTeatcher text,
  relationshipWithTeacherOrMonitorEvaluation smallint,
  relationshipBetweenFamilyAndSchoolEvaluation smallint,
  IntegrationAtSchoolEvaluation smallint,
  sugestion text,
  personId uuid,
  schoolDegree text,
  schoolPeriod text,
  CONSTRAINT EducationDetails_pkey PRIMARY KEY (EducationId),
  CONSTRAINT Education_CycleId_fkey FOREIGN KEY (cycleId) REFERENCES public.Cycles(CycleId),
  CONSTRAINT Education_SchoolId_fkey FOREIGN KEY (schoolId) REFERENCES public.Schools(schoolid),
  CONSTRAINT EducationDetails_personId_fkey FOREIGN KEY (personId) REFERENCES public.People(personId)
);
CREATE TABLE public.Schools (
  schoolid uuid NOT NULL DEFAULT gen_random_uuid(),
  createdAt timestamp with time zone NOT NULL DEFAULT now(),
  updatetAt timestamp with time zone DEFAULT now(),
  active boolean DEFAULT true,
  schoolName text,
  schoolType text,
  hasAEESpace text,
  acronym text,
  CONSTRAINT Schools_pkey PRIMARY KEY (schoolid)
);
CREATE TABLE public.People (
  personId uuid NOT NULL DEFAULT gen_random_uuid(),
  createdAt timestamp with time zone NOT NULL DEFAULT now(),
  updatedAt timestamp with time zone DEFAULT now(),
  active boolean DEFAULT true,
  name text,
  socialName text,
  gender text,
  pronoums text,
  preferredVowel character varying,
  phoneNumber text,
  email text,
  workTitle text,
  maritalStatus text,
  isIndependent boolean,
  isParentOrGuardian boolean,
  foodSelectivity text,
  concedesImageRights boolean,
  diagnosedSince smallint,
  cpf text UNIQUE,
  authUserId uuid UNIQUE,
  guardianId uuid,
  isWorking boolean,
  birthDate date,
  CONSTRAINT People_pkey PRIMARY KEY (personId),
  CONSTRAINT People_guardianId_fkey FOREIGN KEY (guardianId) REFERENCES public.People(personId)
);
CREATE TABLE public.Home (
  homeId uuid NOT NULL DEFAULT gen_random_uuid(),
  country text,
  region text,
  state text,
  city text,
  neighbourhood text,
  streetName text,
  number text,
  complement text,
  zipCode text,
  cycleId uuid,
  personId uuid,
  peopleLiving integer,
  autisticPeopleLiving integer,
  CONSTRAINT Home_pkey PRIMARY KEY (homeId),
  CONSTRAINT Home_cycleId_fkey FOREIGN KEY (cycleId) REFERENCES public.Cycles(CycleId),
  CONSTRAINT Home_personId_fkey FOREIGN KEY (personId) REFERENCES public.People(personId)
);
CREATE TABLE public.RelationshipTypes (
  relationshipTypeId uuid NOT NULL DEFAULT gen_random_uuid(),
  description text NOT NULL,
  CONSTRAINT RelationshipTypes_pkey PRIMARY KEY (relationshipTypeId)
);
CREATE TABLE public.FamilyRelationships (
  familyRelationshipId uuid NOT NULL DEFAULT gen_random_uuid(),
  personid1 uuid,
  personId2 uuid,
  relationshipTypeId uuid,
  CONSTRAINT FamilyRelationships_pkey PRIMARY KEY (familyRelationshipId),
  CONSTRAINT FamilyRelationships_personid1_fkey FOREIGN KEY (personid1) REFERENCES public.People(personId),
  CONSTRAINT FamilyRelationships_personId2_fkey FOREIGN KEY (personId2) REFERENCES public.People(personId),
  CONSTRAINT FamilyRelationships_relationshipTypeId_fkey FOREIGN KEY (relationshipTypeId) REFERENCES public.RelationshipTypes(relationshipTypeId)
);
CREATE TABLE public.SocialAssistance (
  socialAssistanceId uuid NOT NULL DEFAULT gen_random_uuid(),
  personId uuid,
  cycleId uuid,
  hasCIPTEA text,
  hasFreePass text,
  hasSpecialParkingId text,
  usesDipers text,
  familySpecialNeeds text,
  TEAAsMainCID text,
  hasCadUni text,
  hasBPCLOAS text,
  hasTEAReport text,
  medicationTaken text,
  CONSTRAINT SocialAssistance_pkey PRIMARY KEY (socialAssistanceId),
  CONSTRAINT SocialAssistanceDetails_personId_fkey FOREIGN KEY (personId) REFERENCES public.People(personId),
  CONSTRAINT SocialAssistanceDetails_cycleId_fkey FOREIGN KEY (cycleId) REFERENCES public.Cycles(CycleId)
);
CREATE TABLE public.SocialAssistanceDetails (
  socialAssistanceDetailId uuid NOT NULL DEFAULT gen_random_uuid(),
  socialAssistanceId uuid NOT NULL,
  description text,
  CONSTRAINT SocialAssistanceDetails_pkey PRIMARY KEY (socialAssistanceDetailId),
  CONSTRAINT SocialAssistanceDetails_socialAssistanceId_fkey FOREIGN KEY (socialAssistanceId) REFERENCES public.SocialAssistance(socialAssistanceId)
);
CREATE TABLE public.MedicationsTaken (
  medicationTakenId uuid NOT NULL DEFAULT gen_random_uuid(),
  socialAssistanceId uuid NOT NULL,
  name text,
  dosage text,
  timesADay smallint,
  activeIngredient text,
  takenFreeAtPublicHealthcareUnit boolean,
  CONSTRAINT MedicationsTaken_pkey PRIMARY KEY (medicationTakenId),
  CONSTRAINT MedicationsTaken_socialAssistanceId_fkey FOREIGN KEY (socialAssistanceId) REFERENCES public.SocialAssistance(socialAssistanceId)
);
CREATE TABLE public.HealthDetails (
  healthDetailId uuid NOT NULL DEFAULT gen_random_uuid(),
  personId uuid NOT NULL,
  cycleId uuid,
  healthcareUsedMethod text,
  foodAllergies text,
  medicationAllergies text,
  congenitalDiseases text,
  additionalInformations text,
  CONSTRAINT HealthDetails_pkey PRIMARY KEY (healthDetailId),
  CONSTRAINT HealthDetails_personId_fkey FOREIGN KEY (personId) REFERENCES public.People(personId),
  CONSTRAINT HealthDetails_cycleId_fkey FOREIGN KEY (cycleId) REFERENCES public.Cycles(CycleId)
);
CREATE TABLE public.CIDs (
  CIDId uuid NOT NULL DEFAULT gen_random_uuid(),
  healthDetailId uuid NOT NULL,
  description text,
  report text,
  reportDate date,
  CONSTRAINT CIDs_pkey PRIMARY KEY (CIDId),
  CONSTRAINT CIDs_healthDetailId_fkey FOREIGN KEY (healthDetailId) REFERENCES public.HealthDetails(healthDetailId)
);
CREATE TABLE public.OptIn (
  optInId uuid NOT NULL DEFAULT gen_random_uuid(),
  cycleId uuid NOT NULL,
  personId uuid,
  IWantToBeInWhatsAppGroup boolean,
  IWantToReceiveEventsCommunication boolean,
  truthOath boolean,
  CONSTRAINT OptIn_pkey PRIMARY KEY (optInId),
  CONSTRAINT OptIn_cycleId_fkey FOREIGN KEY (cycleId) REFERENCES public.Cycles(CycleId),
  CONSTRAINT OptIn_personId_fkey FOREIGN KEY (personId) REFERENCES public.People(personId)
);
CREATE TABLE public.FetchLogs (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  createdAt timestamp with time zone NOT NULL DEFAULT now(),
  method text,
  url text,
  dataObject text,
  returnCode text,
  CONSTRAINT FetchLogs_pkey PRIMARY KEY (id)
);
CREATE TABLE public.Files (
  fileId uuid NOT NULL DEFAULT gen_random_uuid(),
  createdAt timestamp with time zone NOT NULL DEFAULT now(),
  personId uuid,
  description text,
  publicUrl text,
  field text,
  fileName text,
  CONSTRAINT Files_pkey PRIMARY KEY (fileId),
  CONSTRAINT Files_personId_fkey FOREIGN KEY (personId) REFERENCES public.People(personId)
);
CREATE TABLE public.healthProfessionalNeeds (
  healthProfessionalNeedid uuid NOT NULL DEFAULT gen_random_uuid(),
  createdAt timestamp with time zone NOT NULL DEFAULT now(),
  updatedAt timestamp with time zone,
  HealthDetailsId uuid,
  professionalSpeciality text,
  situation text,
  CONSTRAINT healthProfessionalNeeds_pkey PRIMARY KEY (healthProfessionalNeedid),
  CONSTRAINT healthProfessionalNeeds_HealthDetailsId_fkey FOREIGN KEY (HealthDetailsId) REFERENCES public.HealthDetails(healthDetailId)
);