import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Badge } from './ui/badge';
import { toast } from 'sonner';
import { Search, FileText, Clock } from 'lucide-react';
import apiService from '../services/apiService';

export const DoctorDashboard = ({ user, walletConnected }) => {
  const [records, setRecords] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [patients, setPatients] = useState([]);
  const [showSearchDialog, setShowSearchDialog] = useState(false);
  const [searchEmail, setSearchEmail] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [recordsData, requestsData] = await Promise.all([
        apiService.listRecords(),
        apiService.getOutgoingRequests()
      ]);
      setRecords(recordsData);
      setMyRequests(requestsData);
    } catch (error) {
      toast.error('Failed to load data');
    }
  };

  const handleSearchPatients = async () => {
    try {
      const results = await apiService.searchUsers({ role: 'patient', email: searchEmail });
      setPatients(results);
    } catch (error) {
      toast.error('Search failed');
    }
  };

  const handleRequestAccess = async (patientId) => {
    try {
      await apiService.requestAccess(patientId);
      toast.success('Access request sent');
      setShowSearchDialog(false);
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to request access');
    }
  };

  return (
    <div data-testid="doctor-dashboard" className="space-y-6">
      {/* Request Access Section */}
      <Card data-testid="request-access-section">
        <CardHeader>
          <CardTitle>Request Patient Access</CardTitle>
          <CardDescription>Search for patients and request access to their records</CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog open={showSearchDialog} onOpenChange={setShowSearchDialog}>
            <DialogTrigger asChild>
              <Button data-testid="open-search-dialog-button" className="w-full md:w-auto">
                <Search className="mr-2 h-4 w-4" />
                Search Patients
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="search-dialog">
              <DialogHeader>
                <DialogTitle>Search Patients</DialogTitle>
                <DialogDescription>Find patients by email</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex space-x-2">
                  <Input
                    data-testid="search-email-input"
                    placeholder="patient@example.com"
                    value={searchEmail}
                    onChange={(e) => setSearchEmail(e.target.value)}
                  />
                  <Button data-testid="search-button" onClick={handleSearchPatients}>
                    Search
                  </Button>
                </div>
                {patients.length > 0 && (
                  <div className="space-y-2">
                    {patients.map((patient) => (
                      <div key={patient.id} data-testid={`patient-${patient.id}`} className="flex justify-between items-center p-3 border rounded">
                        <div>
                          <div className="font-medium">{patient.name}</div>
                          <div className="text-sm text-gray-500">{patient.email}</div>
                        </div>
                        <Button
                          data-testid={`request-access-button-${patient.id}`}
                          onClick={() => handleRequestAccess(patient.id)}
                          size="sm"
                        >
                          Request Access
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      {/* My Requests Section */}
      <Card data-testid="my-requests-section">
        <CardHeader>
          <CardTitle>My Access Requests</CardTitle>
          <CardDescription>Track your access requests</CardDescription>
        </CardHeader>
        <CardContent>
          {myRequests.length === 0 ? (
            <p data-testid="no-requests" className="text-center text-gray-500 py-8">No requests sent yet</p>
          ) : (
            <Table data-testid="requests-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Patient ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Blockchain TX</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {myRequests.map((request) => (
                  <TableRow key={request.id} data-testid={`request-row-${request.id}`}>
                    <TableCell className="font-medium">{request.patient_id}</TableCell>
                    <TableCell>
                      <Badge
                        variant={request.status === 'approved' ? 'success' : request.status === 'pending' ? 'warning' : 'secondary'}
                      >
                        {request.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(request.created_at).toLocaleDateString()}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {request.blockchain_tx ? (
                        <a
                          href={`https://sepolia.etherscan.io/tx/${request.blockchain_tx}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          {request.blockchain_tx.slice(0, 10)}...
                        </a>
                      ) : (
                        'Pending'
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Accessible Records Section */}
      <Card data-testid="accessible-records-section">
        <CardHeader>
          <CardTitle>Accessible Records</CardTitle>
          <CardDescription>Records you have permission to view</CardDescription>
        </CardHeader>
        <CardContent>
          {records.length === 0 ? (
            <p data-testid="no-records" className="text-center text-gray-500 py-8">No records accessible yet</p>
          ) : (
            <Table data-testid="records-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>IPFS Hash</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((record) => (
                  <TableRow key={record.id} data-testid={`record-row-${record.id}`}>
                    <TableCell className="font-medium">{record.title}</TableCell>
                    <TableCell>{record.owner_id}</TableCell>
                    <TableCell>{new Date(record.created_at).toLocaleDateString()}</TableCell>
                    <TableCell className="font-mono text-xs">{record.ipfs_hash.slice(0, 12)}...</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
