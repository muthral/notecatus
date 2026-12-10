export default function DataDeletionPolicy() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold mb-4">Data Deletion Policy</h1>

      <div className="space-y-4 text-muted-foreground">
        <p>Last updated: July 2026</p>

        <h2 className="text-lg font-semibold text-foreground">How to Delete Your Data</h2>
        <p>You can delete your data directly within the notecatus app:</p>

        <ol className="list-decimal list-inside space-y-2">
          <li>Open the notecatus app</li>
          <li>Go to the <strong>Library</strong> page</li>
          <li>Find the notebook or data you want to delete</li>
          <li>Click the <strong>Delete</strong> button (trash icon) on the notebook card</li>
          <li>Confirm the deletion when prompted</li>
        </ol>

        <h2 className="text-lg font-semibold text-foreground">What Gets Deleted</h2>
        <ul className="list-disc list-inside space-y-1">
          <li>Notebooks and all their content</li>
          <li>Collections</li>
          <li>Quiz scores and progress data</li>
          <li>Any personal data associated with the deleted items</li>
        </ul>

        <h2 className="text-lg font-semibold text-foreground">Data Retention Period</h2>
        <p>
          Deleted data is permanently removed from our database immediately and cannot be recovered.
          We do not retain any copies of your data after deletion.
        </p>

        <h2 className="text-lg font-semibold text-foreground">Account Deletion</h2>
        <p>
          To delete your entire account and all associated data, please visit our
          <a href="/delete-account" className="text-primary hover:underline ml-1">
            Account Deletion page
          </a>.
        </p>

        <h2 className="text-lg font-semibold text-foreground">Contact Us</h2>
        <p>
          If you have any questions about data deletion, contact us at:
          <a href="mailto:support@notecatus.com" className="text-primary hover:underline ml-1">
            support@notecatus.com
          </a>
        </p>
      </div>
    </div>
  );
}