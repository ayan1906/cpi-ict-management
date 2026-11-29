import { useDispatch, useSelector } from "react-redux";
import DirectoryPage from "../components/DirectoryPage";
import {
  clearMembersError,
  createMember,
  deleteMember,
  editMember,
  selectMembers,
  selectMembersError,
  selectMembersSaving,
  selectMembersStatus,
} from "../store/slices/membersSlice";

export default function Members() {
  const dispatch = useDispatch();
  const items = useSelector(selectMembers);
  const status = useSelector(selectMembersStatus);
  const saving = useSelector(selectMembersSaving);
  const error = useSelector(selectMembersError);

  return (
    <DirectoryPage
      title="Member Directory"
      subtitle="Overview of official members of CPI ICT Club"
      sectionLabel="All Members"
      countLabel="Members"
      addButtonLabel="Add Member"
      designationLabel="Designation"
      designationPlaceholder="e.g. General Member, Web Team"
      extraFieldLabel="Student ID (optional)"
      extraFieldKey="studentId"
      extraFieldPlaceholder="e.g. 641234"
      items={items}
      status={status}
      saving={saving}
      error={error}
      onClearError={() => dispatch(clearMembersError())}
      onCreate={(payload) => dispatch(createMember(payload)).unwrap()}
      onUpdate={(payload) => dispatch(editMember(payload)).unwrap()}
      onDelete={(id) => dispatch(deleteMember(id)).unwrap()}
    />
  );
}
