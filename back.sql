--
-- PostgreSQL database dump - versión 17.7
-- Sistema de gestión de activos y tickets
--

-- Tipos enumerados (ENUMs)
CREATE TYPE public.asset_assignment_condition AS ENUM (
    'Solo uso en sucursal',
    'Libre movilidad',
    'Solicitar préstamos: entre sucursales',
    'Solicitar préstamos: salida externa',
    'Uso en varias sucursales'
);

CREATE TYPE public.asset_status AS ENUM (
    'En almacén',
    'En uso',
    'En reparación',
    'Baja'
);

CREATE TYPE public.asset_tracking_type AS ENUM (
    'Sin seguimiento',
    'Por número de serie',
    'Por número de lote'
);

CREATE TYPE public.assignment_target_type AS ENUM (
    'Usuario',
    'Departamento',
    'Sucursal'
);

CREATE TYPE public.loan_request_status AS ENUM (
    'Pendiente',
    'En revisión',
    'Aprobado',
    'Rechazado'
);

CREATE TYPE public.software_license_type AS ENUM (
    'Canva',
    'Correo electrónico',
    'Office',
    'AnyDesk'
);

CREATE TYPE public.software_license_type_assignment AS ENUM (
    'Dispositivo',
    'Usuario',
    'Departamento',
    'Sucursal',
    'Volumen',
    'Suscripción'
);

CREATE TYPE public.ticket_category AS ENUM (
    'Incidencia',
    'Solicitud',
    'Cambio'
);

CREATE TYPE public.ticket_impact AS ENUM (
    'Usuario único',
    'Departamento',
    'Sucursal',
    'Varias sucursales',
    'Empresa'
);

CREATE TYPE public.ticket_priority AS ENUM (
    'Baja',
    'Media',
    'Alta'
);

CREATE TYPE public.ticket_specific AS ENUM (
    'Laptop',
    'Computadora',
    'Correo electrónico',
    'Impresora',
    'Antivirus',
    'Sistema',
    'Office'
);

CREATE TYPE public.ticket_status AS ENUM (
    'Pendiente',
    'Asignado',
    'En proceso',
    'Resuelto',
    'Cerrado'
);

CREATE TYPE public.ticket_technical_area AS ENUM (
    'Hardware',
    'Software',
    'Red',
    'Accesos o permisos',
    'Periféricos'
);

-- Tablas principales
CREATE TABLE public.asset_assignments (
    id SERIAL PRIMARY KEY,
    asset_id integer NOT NULL,
    assigned_target public.assignment_target_type NOT NULL,
    assigned_to_user_id integer,
    branch_id integer,
    department_id integer,
    assigned_date date DEFAULT CURRENT_DATE,
    condition public.asset_assignment_condition NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT chk_assignment_target CHECK ((((assigned_target = 'Usuario'::public.assignment_target_type) AND (assigned_to_user_id IS NOT NULL) AND (department_id IS NULL) AND (branch_id IS NULL)) OR ((assigned_target = 'Departamento'::public.assignment_target_type) AND (department_id IS NOT NULL) AND (assigned_to_user_id IS NULL) AND (branch_id IS NULL)) OR ((assigned_target = 'Sucursal'::public.assignment_target_type) AND (branch_id IS NOT NULL) AND (assigned_to_user_id IS NULL) AND (department_id IS NULL))))
);

CREATE TABLE public.asset_history (
    id SERIAL PRIMARY KEY,
    asset_id integer NOT NULL,
    changed_by_user_id integer,
    action_type character varying(50) NOT NULL,
    old_status public.asset_status,
    new_status public.asset_status,
    assignment_target public.assignment_target_type,
    assigned_to_user_id integer,
    department_id integer,
    branch_id integer,
    assignment_condition public.asset_assignment_condition,
    change_details text,
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.asset_loan_requests (
    id SERIAL PRIMARY KEY,
    title character varying(255) NOT NULL,
    asset_id integer NOT NULL,
    requested_by_user_id integer NOT NULL,
    approved_by_user_id integer,
    reason text NOT NULL,
    usage_conditions text,
    start_date date NOT NULL,
    expected_return_date date NOT NULL,
    actual_return_date date,
    status public.loan_request_status DEFAULT 'Pendiente'::public.loan_request_status,
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.assets (
    id SERIAL PRIMARY KEY,
    device_model_id integer NOT NULL,
    serial_number character varying(50) UNIQUE,
    lot_number character varying(50),
    status public.asset_status DEFAULT 'En almacén'::public.asset_status,
    supplier_id integer,
    purchase_date date,
    entry_date date DEFAULT CURRENT_DATE,
    warranty_expiration_date date,
    notes text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.branches (
    id SERIAL PRIMARY KEY,
    name character varying(20) NOT NULL UNIQUE,
    street character varying(20),
    external_number character varying(6),
    internal_number character varying(6),
    neighborhood character varying(6),
    city character varying(20),
    state character varying(20),
    postal_code character(5),
    country character varying(30),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.comments (
    id SERIAL PRIMARY KEY,
    user_id integer NOT NULL,
    comment_text text NOT NULL,
    commentable_id integer NOT NULL,
    commentable_type character varying(50) NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.departments (
    id SERIAL PRIMARY KEY,
    name character varying(20) NOT NULL UNIQUE,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.device_brands (
    id SERIAL PRIMARY KEY,
    name character varying(50) NOT NULL UNIQUE
);

CREATE TABLE public.device_models (
    id SERIAL PRIMARY KEY,
    model_name character varying(50) NOT NULL,
    device_type_id integer NOT NULL,
    brand_id integer NOT NULL,
    tracking_type public.asset_tracking_type DEFAULT 'Sin seguimiento'::public.asset_tracking_type NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.device_types (
    id SERIAL PRIMARY KEY,
    name character varying(50) NOT NULL UNIQUE
);

CREATE TABLE public.evidences (
    id SERIAL PRIMARY KEY,
    file_url text NOT NULL,
    file_name character varying(255),
    mime_type character varying(100),
    uploaded_by_user_id integer,
    attachable_id integer NOT NULL,
    attachable_type character varying(50) NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.jobs (
    id SERIAL PRIMARY KEY,
    name character varying(20) NOT NULL UNIQUE,
    email_format_template character varying(100),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.position_checklists (
    id SERIAL PRIMARY KEY,
    job_id integer NOT NULL,
    item_description character varying(255) NOT NULL,
    UNIQUE (job_id, item_description)
);

CREATE TABLE public.remote_sessions (
    id SERIAL PRIMARY KEY,
    ticket_id integer NOT NULL,
    technician_user_id integer NOT NULL,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone,
    notes text,
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.roles (
    id SERIAL PRIMARY KEY,
    name character varying(20) NOT NULL UNIQUE
);

CREATE TABLE public.software_license_assignments (
    id SERIAL PRIMARY KEY,
    license_id integer NOT NULL,
    asset_id integer,
    user_id integer,
    branch_id integer,
    department_id integer,
    assigned_date timestamp with time zone DEFAULT now(),
    CONSTRAINT chk_one_assignment_target CHECK ((((asset_id IS NOT NULL) AND (user_id IS NULL) AND (branch_id IS NULL) AND (department_id IS NULL)) OR ((asset_id IS NULL) AND (user_id IS NOT NULL) AND (branch_id IS NULL) AND (department_id IS NULL)) OR ((asset_id IS NULL) AND (user_id IS NULL) AND (branch_id IS NOT NULL) AND (department_id IS NULL)) OR ((asset_id IS NULL) AND (user_id IS NULL) AND (branch_id IS NULL) AND (department_id IS NOT NULL))))
);

CREATE TABLE public.software_licenses (
    id SERIAL PRIMARY KEY,
    license_type public.software_license_type NOT NULL,
    notes text,
    license_key character varying(255) UNIQUE,
    total_seats integer DEFAULT 1 NOT NULL,
    expiration_date date,
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.suppliers (
    id SERIAL PRIMARY KEY,
    name character varying(100) NOT NULL UNIQUE,
    contact_person character varying(255),
    contact_email character varying(100),
    contact_phone character varying(20)
);

CREATE TABLE public.ticket_checklist_items (
    id SERIAL PRIMARY KEY,
    ticket_id integer NOT NULL,
    checklist_item_id integer NOT NULL,
    is_completed boolean DEFAULT false,
    completed_by_user_id integer,
    completed_at timestamp with time zone,
    UNIQUE (ticket_id, checklist_item_id)
);

CREATE TABLE public.ticket_history (
    id SERIAL PRIMARY KEY,
    ticket_id integer NOT NULL,
    changed_by_user_id integer,
    old_status public.ticket_status,
    new_status public.ticket_status,
    old_assigned_to_id integer,
    new_assigned_to_id integer,
    old_priority public.ticket_priority,
    new_priority public.ticket_priority,
    change_description text,
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.tickets (
    id SERIAL PRIMARY KEY,
    title character varying(255) NOT NULL,
    description text NOT NULL,
    status public.ticket_status DEFAULT 'Pendiente'::public.ticket_status,
    priority public.ticket_priority NOT NULL,
    created_by_user_id integer NOT NULL,
    assigned_to_user_id integer,
    assigned_by_user_id integer,
    asset_id integer,
    branch_id integer,
    department_id integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    estimated_date date,
    assigned_at timestamp with time zone,
    in_progress_at timestamp with time zone,
    resolved_at timestamp with time zone,
    closed_at timestamp with time zone
);

CREATE TABLE public.users (
    id SERIAL PRIMARY KEY,
    first_name character varying(50) NOT NULL,
    last_name character varying(50) NOT NULL,
    email character varying(100) NOT NULL UNIQUE,
    password_hash character varying(255) NOT NULL,
    role_id integer NOT NULL,
    branch_id integer NOT NULL,
    department_id integer NOT NULL,
    job_id integer NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Índices para relaciones polimórficas
CREATE INDEX idx_comments_polymorphic ON public.comments USING btree (commentable_id, commentable_type);
CREATE INDEX idx_evidences_polymorphic ON public.evidences USING btree (attachable_id, attachable_type);

-- Restricciones de clave foránea
ALTER TABLE public.asset_assignments ADD CONSTRAINT asset_assignments_asset_id_fkey FOREIGN KEY (asset_id) REFERENCES public.assets(id);
ALTER TABLE public.asset_assignments ADD CONSTRAINT asset_assignments_assigned_to_user_id_fkey FOREIGN KEY (assigned_to_user_id) REFERENCES public.users(id);
ALTER TABLE public.asset_assignments ADD CONSTRAINT asset_assignments_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);
ALTER TABLE public.asset_assignments ADD CONSTRAINT asset_assignments_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id);

ALTER TABLE public.asset_history ADD CONSTRAINT asset_history_asset_id_fkey FOREIGN KEY (asset_id) REFERENCES public.assets(id);
ALTER TABLE public.asset_history ADD CONSTRAINT asset_history_assigned_to_user_id_fkey FOREIGN KEY (assigned_to_user_id) REFERENCES public.users(id);
ALTER TABLE public.asset_history ADD CONSTRAINT asset_history_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);
ALTER TABLE public.asset_history ADD CONSTRAINT asset_history_changed_by_user_id_fkey FOREIGN KEY (changed_by_user_id) REFERENCES public.users(id);
ALTER TABLE public.asset_history ADD CONSTRAINT asset_history_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id);

ALTER TABLE public.asset_loan_requests ADD CONSTRAINT asset_loan_requests_approved_by_user_id_fkey FOREIGN KEY (approved_by_user_id) REFERENCES public.users(id);
ALTER TABLE public.asset_loan_requests ADD CONSTRAINT asset_loan_requests_asset_id_fkey FOREIGN KEY (asset_id) REFERENCES public.assets(id);
ALTER TABLE public.asset_loan_requests ADD CONSTRAINT asset_loan_requests_requested_by_user_id_fkey FOREIGN KEY (requested_by_user_id) REFERENCES public.users(id);

ALTER TABLE public.assets ADD CONSTRAINT assets_device_model_id_fkey FOREIGN KEY (device_model_id) REFERENCES public.device_models(id);
ALTER TABLE public.assets ADD CONSTRAINT assets_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.suppliers(id);

ALTER TABLE public.comments ADD CONSTRAINT comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);

ALTER TABLE public.device_models ADD CONSTRAINT device_models_brand_id_fkey FOREIGN KEY (brand_id) REFERENCES public.device_brands(id);
ALTER TABLE public.device_models ADD CONSTRAINT device_models_device_type_id_fkey FOREIGN KEY (device_type_id) REFERENCES public.device_types(id);

ALTER TABLE public.evidences ADD CONSTRAINT evidences_uploaded_by_user_id_fkey FOREIGN KEY (uploaded_by_user_id) REFERENCES public.users(id);

ALTER TABLE public.position_checklists ADD CONSTRAINT position_checklists_job_id_fkey FOREIGN KEY (job_id) REFERENCES public.jobs(id);

ALTER TABLE public.remote_sessions ADD CONSTRAINT remote_sessions_technician_user_id_fkey FOREIGN KEY (technician_user_id) REFERENCES public.users(id);
ALTER TABLE public.remote_sessions ADD CONSTRAINT remote_sessions_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id);

ALTER TABLE public.software_license_assignments ADD CONSTRAINT software_license_assignments_asset_id_fkey FOREIGN KEY (asset_id) REFERENCES public.assets(id);
ALTER TABLE public.software_license_assignments ADD CONSTRAINT software_license_assignments_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);
ALTER TABLE public.software_license_assignments ADD CONSTRAINT software_license_assignments_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id);
ALTER TABLE public.software_license_assignments ADD CONSTRAINT software_license_assignments_license_id_fkey FOREIGN KEY (license_id) REFERENCES public.software_licenses(id);
ALTER TABLE public.software_license_assignments ADD CONSTRAINT software_license_assignments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);

ALTER TABLE public.ticket_checklist_items ADD CONSTRAINT ticket_checklist_items_checklist_item_id_fkey FOREIGN KEY (checklist_item_id) REFERENCES public.position_checklists(id);
ALTER TABLE public.ticket_checklist_items ADD CONSTRAINT ticket_checklist_items_completed_by_user_id_fkey FOREIGN KEY (completed_by_user_id) REFERENCES public.users(id);
ALTER TABLE public.ticket_checklist_items ADD CONSTRAINT ticket_checklist_items_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id);

ALTER TABLE public.ticket_history ADD CONSTRAINT ticket_history_changed_by_user_id_fkey FOREIGN KEY (changed_by_user_id) REFERENCES public.users(id);
ALTER TABLE public.ticket_history ADD CONSTRAINT ticket_history_new_assigned_to_id_fkey FOREIGN KEY (new_assigned_to_id) REFERENCES public.users(id);
ALTER TABLE public.ticket_history ADD CONSTRAINT ticket_history_old_assigned_to_id_fkey FOREIGN KEY (old_assigned_to_id) REFERENCES public.users(id);
ALTER TABLE public.ticket_history ADD CONSTRAINT ticket_history_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id);

ALTER TABLE public.tickets ADD CONSTRAINT tickets_asset_id_fkey FOREIGN KEY (asset_id) REFERENCES public.assets(id);
ALTER TABLE public.tickets ADD CONSTRAINT tickets_assigned_by_user_id_fkey FOREIGN KEY (assigned_by_user_id) REFERENCES public.users(id);
ALTER TABLE public.tickets ADD CONSTRAINT tickets_assigned_to_user_id_fkey FOREIGN KEY (assigned_to_user_id) REFERENCES public.users(id);
ALTER TABLE public.tickets ADD CONSTRAINT tickets_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);
ALTER TABLE public.tickets ADD CONSTRAINT tickets_created_by_user_id_fkey FOREIGN KEY (created_by_user_id) REFERENCES public.users(id);
ALTER TABLE public.tickets ADD CONSTRAINT tickets_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id);

ALTER TABLE public.users ADD CONSTRAINT users_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);
ALTER TABLE public.users ADD CONSTRAINT users_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id);
ALTER TABLE public.users ADD CONSTRAINT users_job_id_fkey FOREIGN KEY (job_id) REFERENCES public.jobs(id);
ALTER TABLE public.users ADD CONSTRAINT users_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id);

-- Datos de ejemplo (opcional)
-- INSERT INTO public.roles (name) VALUES ('Administrador'), ('Técnico'), ('Usuario');
-- INSERT INTO public.departments (name) VALUES ('TI'), ('Recursos Humanos'), ('Ventas');
-- INSERT INTO public.branches (name, city) VALUES ('Sucursal Central', 'Ciudad de México'), ('Sucursal Norte', 'Monterrey');