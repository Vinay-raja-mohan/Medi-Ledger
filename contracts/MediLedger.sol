// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract MediLedger {
    struct MedicalRecord {
        string ipfsHash;
        uint256 timestamp;
        bool exists;
    }

    struct AccessPermission {
        bool granted;
        uint256 grantedAt;
    }

    mapping(address => mapping(uint256 => MedicalRecord)) public patientRecords;
    mapping(address => uint256) public recordCount;
    mapping(address => mapping(address => AccessPermission)) public accessPermissions;
    
    event RecordAdded(address indexed patient, uint256 indexed recordId, string ipfsHash, uint256 timestamp);
    event AccessGranted(address indexed patient, address indexed doctor, uint256 timestamp);
    event AccessRevoked(address indexed patient, address indexed doctor, uint256 timestamp);

    function addRecord(string memory _ipfsHash) public {
        uint256 recordId = recordCount[msg.sender];
        patientRecords[msg.sender][recordId] = MedicalRecord({
            ipfsHash: _ipfsHash,
            timestamp: block.timestamp,
            exists: true
        });
        recordCount[msg.sender]++;
        
        emit RecordAdded(msg.sender, recordId, _ipfsHash, block.timestamp);
    }

    function grantAccess(address _doctor) public {
        require(_doctor != address(0), "Invalid doctor address");
        accessPermissions[msg.sender][_doctor] = AccessPermission({
            granted: true,
            grantedAt: block.timestamp
        });
        
        emit AccessGranted(msg.sender, _doctor, block.timestamp);
    }

    function revokeAccess(address _doctor) public {
        require(_doctor != address(0), "Invalid doctor address");
        accessPermissions[msg.sender][_doctor] = AccessPermission({
            granted: false,
            grantedAt: block.timestamp
        });
        
        emit AccessRevoked(msg.sender, _doctor, block.timestamp);
    }

    function getRecord(address _patient, uint256 _recordId) public view returns (string memory, uint256) {
        require(
            msg.sender == _patient || accessPermissions[_patient][msg.sender].granted,
            "Access denied"
        );
        require(patientRecords[_patient][_recordId].exists, "Record does not exist");
        
        MedicalRecord memory record = patientRecords[_patient][_recordId];
        return (record.ipfsHash, record.timestamp);
    }

    function hasAccess(address _patient, address _doctor) public view returns (bool) {
        return accessPermissions[_patient][_doctor].granted;
    }

    function getRecordCount(address _patient) public view returns (uint256) {
        return recordCount[_patient];
    }
}