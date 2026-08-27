export const SERVICES = [
  {
    slug: 'pending-ration-list',
    name: 'Pending Ration List',
    description: 'Compare two FPS transaction reports and find ration cards missing from the newer report.',
  },
];

export function getServiceBySlug(slug) {
  return SERVICES.find((s) => s.slug === slug);
}
