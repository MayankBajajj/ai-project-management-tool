import { useParams } from "react-router-dom";
import Modal from "../../../components/Modal/Modal";
import MemberInviter from "../../../components/MemberInviter/MemberInviter";

const InviteMemberModal = ({ isOpen, onClose }) => {
  const { projectId } = useParams();

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Invite a member">
      <MemberInviter projectId={projectId} onMemberAdded={onClose} />
    </Modal>
  );
};

export default InviteMemberModal;
