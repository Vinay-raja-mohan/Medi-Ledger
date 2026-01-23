import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Badge } from './ui/badge';
import { toast } from 'sonner';
import { FileUp, Users, Clock, CheckCircle, XCircle } from 'lucide-react';
import apiService from '../services/apiService';
import ipfsService from '../services/ipfsService';
import web3Service from '../services/web3Service';

export const PatientDashboard = ({ user, walletConnected }) => {
  const [records, setRecords] = useState([]);
  const [accessRequests, setAccessRequests] = useState([]);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [uploadForm, setUploadForm] = useState({ title: '', description: '', file: null });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [recordsData, requestsData] = await Promise.all([
        apiService.listRecords(),
        apiService.getIncomingRequests()
      ]);
      setRecords(recordsData);
      setAccessRequests(requestsData);
    } catch (error) {
      toast.error('Failed to load data');
    }
  };

  const handleFileChange = (e) => {
    setUploadForm({ ...uploadForm, file: e.target.files[0] });
  };

  const handleUpload = async () => {
    if (!uploadForm.file || !uploadForm.title) {
      toast.error('Please fill all fields');
      return;
    }

    if (!walletConnected) {
      toast.error('Please connect your wallet first');
      return;
    }

    setUploading(true);
    try {
      // Step 1: Upload to IPFS
      toast.info('Uploading to IPFS...');
      const ipfsHash = await ipfsService.uploadFile(uploadForm.file);

      // Step 2: Add to blockchain
      toast.info('Adding to blockchain...');
      const txHash = await web3Service.addRecord(ipfsHash);

      // Step 3: Store metadata in backend
      toast.info('Saving metadata...');
      const formData = new FormData();
      formData.append('title', uploadForm.title);
      formData.append('description', uploadForm.description || '');
      formData.append('file', uploadForm.file);
      formData.append('blockchain_tx', txHash);
      formData.append('ipfs_hash', ipfsHash);

      await apiService.uploadRecord(formData);

      toast.success('Record uploaded successfully!');
      setShowUploadDialog(false);
      setUploadForm({ title: '', description: '', file: null });
      loadData();
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to upload record');
    } finally {
      setUploading(false);
    }
  };

  const handleGrantAccess = async (requestId, doctorWallet) => {
    if (!walletConnected) {
      toast.error('Please connect your wallet first');
      return;
    }

    try {
      toast.info('Processing blockchain transaction...');
      const txHash = await web3Service.grantAccess(doctorWallet);
      await apiService.grantAccess(requestId, txHash);
      toast.success('Access granted successfully');
      loadData();
    } catch (error) {
      toast.error(error.message || 'Failed to grant access');
    }
  };

  const handleRevokeAccess = async (requestId, doctorWallet) => {
    if (!walletConnected) {
      toast.error('Please connect your wallet first');
      return;
    }

    try {
      toast.info('Processing blockchain transaction...');
      const txHash = await web3Service.revokeAccess(doctorWallet);
      await apiService.revokeAccess(requestId, txHash);
      toast.success('Access revoked successfully');
      loadData();
    } catch (error) {
      toast.error(error.message || 'Failed to revoke access');
    }
  };

  return (
    <div data-testid="patient-dashboard" className="space-y-6">
      {/* Upload Section */}
      <Card data-testid="upload-section">
        <CardHeader>
          <CardTitle>Medical Records</CardTitle>
          <CardDescription>Upload and manage your medical records securely</CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
            <DialogTrigger asChild>
              <Button data-testid="open-upload-dialog-button" className="w-full md:w-auto">
                <FileUp className="mr-2 h-4 w-4" />
                Upload New Record
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="upload-dialog">
              <DialogHeader>
                <DialogTitle>Upload Medical Record</DialogTitle>
                <DialogDescription>Upload your medical document to blockchain</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">Title</Label>
                  <Input
                    data-testid="upload-title-input"
                    id="title"
                    value={uploadForm.title}
                    onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                    placeholder="e.g., Blood Test Results"
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Textarea
                    data-testid="upload-description-input"
                    id="description"
                    value={uploadForm.description}
                    onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
                    placeholder="Additional notes..."
                  />
                </div>
                <div>
                  <Label htmlFor="file">File</Label>
                  <Input
                    data-testid="upload-file-input"
                    id="file"
                    type="file"
                    onChange={handleFileChange}
                  />
                </div>
                <Button data-testid="upload-submit-button" onClick={handleUpload} disabled={uploading} className="w-full">
                  {uploading ? 'Uploading...' : 'Upload to Blockchain'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Records List */}
          <div className="mt-6">
            {records.length === 0 ? (
              <p data-testid="no-records" className="text-center text-gray-500 py-8">No records yet. Upload your first record!</p>
            ) : (
              <Table data-testid="records-table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>IPFS Hash</TableHead>
                    <TableHead>Blockchain TX</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((record) => (
                    <TableRow key={record.id} data-testid={`record-row-${record.id}`}>
                      <TableCell className="font-medium">{record.title}</TableCell>
                      <TableCell>{new Date(record.created_at).toLocaleDateString()}</TableCell>
                      <TableCell className="font-mono text-xs">{record.ipfs_hash.slice(0, 12)}...</TableCell>
                      <TableCell className="font-mono text-xs">
                        <a
                          href={`https://sepolia.etherscan.io/tx/${record.blockchain_tx}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          {record.blockchain_tx.slice(0, 10)}...
                        </a>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Access Requests Section */}
      <Card data-testid="access-requests-section">
        <CardHeader>
          <CardTitle>Access Requests</CardTitle>
          <CardDescription>Manage doctor access to your records</CardDescription>
        </CardHeader>
        <CardContent>
          {accessRequests.length === 0 ? (
            <p data-testid="no-requests" className="text-center text-gray-500 py-8">No access requests</p>
          ) : (
            <Table data-testid="access-requests-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Doctor ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accessRequests.map((request) => (
                  <TableRow key={request.id} data-testid={`access-request-${request.id}`}>
                    <TableCell className="font-medium">{request.doctor_id}</TableCell>
                    <TableCell>
                      <Badge
                        variant={request.status === 'approved' ? 'success' : request.status === 'pending' ? 'warning' : 'secondary'}
                      >
                        {request.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(request.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      {request.status === 'pending' && (
                        <Button
                          data-testid={`grant-access-button-${request.id}`}
                          onClick={() => handleGrantAccess(request.id, request.patient_address)}
                          size="sm"
                        >
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Grant
                        </Button>
                      )}
                      {request.status === 'approved' && (
                        <Button
                          data-testid={`revoke-access-button-${request.id}`}
                          onClick={() => handleRevokeAccess(request.id, request.patient_address)}
                          size="sm"
                          variant="destructive"
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          Revoke
                        </Button>
                      )}
                    </TableCell>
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
