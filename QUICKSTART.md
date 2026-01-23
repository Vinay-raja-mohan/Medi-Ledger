# MediLedger - Quick Start Guide

## IMPORTANT: Smart Contract Deployment Required

⚠️ **Before using the application, you MUST deploy the smart contract to Sepolia testnet.**

### Quick Deployment Steps:

1. **Go to Remix IDE**: https://remix.ethereum.org
2. **Create new file**: `MediLedger.sol`
3. **Copy contract code** from `/app/contracts/MediLedger.sol`
4. **Compile** with Solidity 0.8.0+
5. **Deploy**:
   - Environment: "Injected Provider - MetaMask"
   - Network: Sepolia Testnet
   - Click "Deploy" and confirm transaction
6. **Copy deployed contract address**
7. **Update environment variables**:
   ```bash
   # Update /app/backend/.env
   CONTRACT_ADDRESS="<your-contract-address>"
   
   # Update /app/frontend/.env
   REACT_APP_CONTRACT_ADDRESS="<your-contract-address>"
   ```
8. **Restart services**:
   ```bash
   sudo supervisorctl restart backend frontend
   ```

## Getting Test ETH

Get free Sepolia ETH from:
- https://sepoliafaucet.com/
- https://www.infura.io/faucet/sepolia

## Quick Start (After Contract Deployment)

### 1. Register Users

**Patient Account:**
- Go to: https://securemedchain-1.preview.emergentagent.com
- Click "Register"
- Fill in details:
  - Name: Patient User
  - Email: patient@test.com
  - Password: Test123!
  - Role: Patient
  - Wallet: (your MetaMask address)
- Click "Register"

**Doctor Account:**
- Repeat above with:
  - Email: doctor@test.com
  - Role: Doctor

### 2. Login & Connect Wallet

1. Login with patient account
2. Click "Connect Wallet" button
3. Approve MetaMask connection
4. Switch to Sepolia network if prompted

### 3. Upload Medical Record (Patient)

1. Click "Upload New Record"
2. Fill in:
   - Title: "Blood Test Results"
   - Description: "Annual checkup"
   - Select a test file
3. Click "Upload to Blockchain"
4. Confirm 3 transactions:
   - IPFS upload (automatic)
   - Blockchain transaction (MetaMask)
   - Backend save (automatic)

### 4. Request Access (Doctor)

1. Logout and login as doctor
2. Connect wallet
3. Click "Search Patients"
4. Enter: patient@test.com
5. Click "Request Access"

### 5. Grant Access (Patient)

1. Logout and login as patient
2. Go to "Access Requests" section
3. Click "Grant" on pending request
4. Confirm MetaMask transaction

### 6. View Records (Doctor)

1. Login as doctor
2. View "Accessible Records" section
3. See granted records

## Services Running

- Backend API: Port 8001
- Frontend: Port 3000
- MongoDB: Port 27017  
- IPFS: Port 5001

## Check Service Status

```bash
# Check all services
sudo supervisorctl status

# View logs
tail -f /var/log/supervisor/backend.*.log
tail -f /var/log/supervisor/frontend.*.log

# Check IPFS
curl http://127.0.0.1:5001/api/v0/version
```

## Troubleshooting

### Contract Not Deployed
**Error**: "Contract not initialized"
**Solution**: Deploy smart contract first (see above)

### MetaMask Not Connecting
**Solution**:
- Install MetaMask extension
- Switch to Sepolia network
- Refresh page

### IPFS Upload Failing
**Solution**:
```bash
# Check IPFS daemon
ps aux | grep ipfs

# Restart if needed
pkill ipfs
nohup ipfs daemon > /tmp/ipfs_daemon.log 2>&1 &
```

### Transaction Failing
**Causes**:
- Insufficient Sepolia ETH
- Wrong network
- Contract not deployed

**Solution**:
- Get test ETH from faucet
- Verify contract address in `.env` files
- Check MetaMask is on Sepolia

## API Endpoints

### Test Backend
```bash
curl https://securemedchain-1.preview.emergentagent.com/api/
```

### Register User
```bash
curl -X POST https://securemedchain-1.preview.emergentagent.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@test.com",
    "password": "Test123!",
    "name": "Test User",
    "role": "patient"
  }'
```

### Login
```bash
curl -X POST https://securemedchain-1.preview.emergentagent.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@test.com",
    "password": "Test123!"
  }'
```

## Project Structure

```
/app/
├── backend/           # FastAPI backend
│   ├── server.py      # Main API
│   ├── models.py      # Data models
│   ├── auth.py        # JWT auth
│   ├── encryption.py  # File encryption
│   └── ipfs_service.py # IPFS integration
├── frontend/          # React frontend
│   ├── src/
│   │   ├── pages/     # Login, Register, Dashboard
│   │   ├── components/ # Patient & Doctor dashboards
│   │   └── services/  # API, Web3, IPFS services
├── contracts/         # Solidity smart contract
└── README.md          # Full documentation
```

## Support

For detailed documentation, see: `/app/README.md`

## Security Warning

⚠️ **This is a testnet demonstration**
- Only use test wallets
- Never upload real medical data
- Not for production use without security audit
