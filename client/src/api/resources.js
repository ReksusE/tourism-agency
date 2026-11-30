import http from './http';

export const resourceApi = (resource) => ({
  list: (params) => http.get(`/${resource}`, { params }),
  get: (id) => http.get(`/${resource}/${id}`),
  create: (body) => http.post(`/${resource}`, body),
  update: (id, body) => http.put(`/${resource}/${id}`, body),
  remove: (id) => http.delete(`/${resource}/${id}`),
});

export const reportsApi = {
  sales: (params) => http.get('/reports/sales', { params }),
  popular: (params) => http.get('/reports/popular', { params }),
};
