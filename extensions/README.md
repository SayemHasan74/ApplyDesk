# Save to ApplyDesk · Brave Work

Load the unpacked folder `E:\Codes\ApplyDesk\extensions\applydesk-brave` in the Work profile at `brave://extensions`. Keep the folder in place. Sign into [ApplyDesk](https://apply-desk-six.vercel.app/login) as owner in that profile. No app deployment or API key is needed.

- On a standalone LinkedIn job with a browser title like “Analyst | Example | LinkedIn”, click the bookmark icon or press **Alt+Shift+J**. This opens a review form with the role, company and listing link. If the shortcut conflicts, check `brave://extensions/shortcuts`.
- To include details, select the text of **one** job on a LinkedIn Jobs page, right-click and choose **Save selection to ApplyDesk**. This uses the selected text supplied by Brave. For search pages, check that the URL identifies the selected opening. The extension cannot see which other card you meant.
- If information is unclear, complete the compact form. A listing URL must include a job ID. Selection formatting varies. You can paste the job description into the form. Recognized fields include separate lines starting with Company:, Role:, Location:, Salary:, Requirements:, Eligibility:, Apply URL: and Deadline:. Dates can use 2027-05-02 or 2 May 2027. The first 4,000 characters become the description. A missing date stays blank.
- Every capture opens the review form. Check the extracted details and click Save to ApplyDesk to send the job. Closing the form sends nothing. A check mark means saved. DUP means ApplyDesk already tracks the same role and company. Hover for details. Refresh [Jobs](https://apply-desk-six.vercel.app/jobs) or the dashboard to see changes. If a save is unconfirmed, check Jobs before retrying.

No LinkedIn page injection, automated scraping, application submission, AI or email access. Brave provides the invoked tab's title and URL or your selection. An isolated script on the exact ApplyDesk origin checks owner access then posts to the existing Jobs API using the current session. Avoid switching accounts during a save. A background tab may open briefly. Pending form data uses session storage and is removed when the editor loads or the source tab closes.

After a local update, click Reload in Brave's extension manager. Remove the extension there to uninstall. Removing it leaves saved jobs in ApplyDesk.

Feed posts are supported through selected text on the post permalink. Open the post itself, select its recruitment paragraph and deadline, then choose Save selection to ApplyDesk. The parser recognizes explicit lines and announcements such as “Example is recruiting for its Graduate Internship Program”. Unclear announcements still open the editor. It reads text only, so a deadline available solely inside an image cannot be extracted. A post URL is saved when no explicit application URL is present. Links hidden in comments are not automatically collected.

