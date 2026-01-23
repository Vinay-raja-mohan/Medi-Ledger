import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

class ApiService {
  constructor() {
    this.token = localStorage.getItem('token');
  }

  setToken(token) {
    this.token = token;
    localStorage.setItem('token', token);
  }

  getToken() {
    return this.token || localStorage.getItem('token');
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('token');
  }

  getHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    return headers;
  }

  // Auth
  async register(data) {
    const response = await axios.post(`${API}/auth/register`, data);
    return response.data;
  }

  async login(data) {
    const response = await axios.post(`${API}/auth/login`, data);
    this.setToken(response.data.access_token);
    return response.data;
  }

  async getCurrentUser() {
    const response = await axios.get(`${API}/user/me`, { headers: this.getHeaders() });
    return response.data;
  }

  logout() {
    this.clearToken();
  }

  // Records
  async uploadRecord(formData) {
    const headers = { ...this.getHeaders(), 'Content-Type': 'multipart/form-data' };
    const response = await axios.post(`${API}/records/upload`, formData, { headers });
    return response.data;
  }

  async listRecords() {
    const response = await axios.get(`${API}/records/list`, { headers: this.getHeaders() });
    return response.data;
  }

  async getRecord(recordId) {
    const response = await axios.get(`${API}/records/${recordId}`, { headers: this.getHeaders() });
    return response.data;
  }

  async downloadRecord(recordId) {
    const response = await axios.get(`${API}/records/${recordId}/download`, { headers: this.getHeaders() });
    return response.data;
  }

  // Access Management
  async requestAccess(patientId) {
    const response = await axios.post(`${API}/access/request`, { patient_id: patientId }, { headers: this.getHeaders() });
    return response.data;
  }

  async getIncomingRequests() {
    const response = await axios.get(`${API}/access/requests/incoming`, { headers: this.getHeaders() });
    return response.data;
  }

  async getOutgoingRequests() {
    const response = await axios.get(`${API}/access/requests/outgoing`, { headers: this.getHeaders() });
    return response.data;
  }

  async grantAccess(requestId, blockchainTx) {
    const formData = new FormData();
    formData.append('blockchain_tx', blockchainTx);
    const response = await axios.post(`${API}/access/grant/${requestId}`, formData, { headers: this.getHeaders() });
    return response.data;
  }

  async revokeAccess(requestId, blockchainTx) {
    const formData = new FormData();
    formData.append('blockchain_tx', blockchainTx);
    const response = await axios.post(`${API}/access/revoke/${requestId}`, formData, { headers: this.getHeaders() });
    return response.data;
  }

  async searchUsers(params) {
    const query = new URLSearchParams(params).toString();
    const response = await axios.get(`${API}/users/search?${query}`, { headers: this.getHeaders() });
    return response.data;
  }
}

export default new ApiService();
