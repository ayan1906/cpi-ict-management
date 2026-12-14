import { useDispatch, useSelector } from "react-redux";
import DirectoryPage from "../components/DirectoryPage";
import {
  clearCommitteeError,
  createCommitteeMember,
  deleteCommitteeMember,
  editCommitteeMember,
  selectCommitteeError,
  selectCommitteeMembers,
  selectCommitteeSaving,
  selectCommitteeStatus,
} from "../store/slices/committeeSlice";

const COMMITTEE_DESIGNATIONS = [
  "Mentor",
  "President",
  "Vice President",
  "General Secretary",
  "Treasurer",
  "Course Incharge",
  "Volunteer Head",
  "Graphics Designer",
  "Volunteer",
];

export default function Committee() {
  const dispatch = useDispatch();
  const items = useSelector(selectCommitteeMembers);
  const status = useSelector(selectCommitteeStatus);
  const saving = useSelector(selectCommitteeSaving);
  const error = useSelector(selectCommitteeError);

  return (
    <DirectoryPage
      title="Committee Directory"
      subtitle="Overview of official committee members of CPI ICT Club"
      sectionLabel="All Committee Members"
      countLabel="Members"
      addButtonLabel="Add Committee"
      designationLabel="Designation"
      designationPlaceholder="e.g. Mentor, President, Vice President"
      designationSuggestions={COMMITTEE_DESIGNATIONS}
      idFieldKey="memberId"
      idFieldLabel="ID (6-digit)"
      idFieldPlaceholder="e.g. 123456"
      extraFieldLabel="Session (optional)"
      extraFieldKey="session"
      extraFieldPlaceholder="e.g. 2025-2026"
      items={items}
      status={status}
      saving={saving}
      error={error}
      onClearError={() => dispatch(clearCommitteeError())}
      onCreate={(payload) => dispatch(createCommitteeMember(payload)).unwrap()}
      onUpdate={(payload) => dispatch(editCommitteeMember(payload)).unwrap()}
      onDelete={(id) => dispatch(deleteCommitteeMember(id)).unwrap()}
    />
  );
}
