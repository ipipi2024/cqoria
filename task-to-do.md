I1)n the chat page header, the "New Chat" tab is below "Chat History" tab. I want you to swtich so that the "Chat History" tab is below the "New       
  Chat" tab. After that, I want you list all the chat history under the "chat history" tab so that the user dooes not have to go the chat/sessions     
  page to view them all.

 2) I want you to make the books page to use the same header as the chatpage, but this time insteaf showing the chat history, show "books list" that shows the list of all the books uploaded. In the main page of the books page, just put a upload file input that allows user to upload pdf books.

 3) Right now in the chat page header, the chat history is not shown by default and if user wants to see it, they have to click the arow icon to see it. I want you change it so that it is shown by default and if user does ntowant to see it they hide it themselve by clicking the arrow. 

 4) Instead of heaving to highlight

 5) 
 I want to implement a feature where users can invite someone to share a chat session. This means that the chat session and its branches can both be viewed and prompted by both users. Do you think I should create a separate chatspace session collection or just use exisiting chat session but allow multiple people.

 User can


Task to do:
Can you examine my codebase and tell me how the focus mode works 
I used the focused mode that to make sure the when user enters a new prompt, it get pushed to top which gives more spaces for new response to populate. But I am thinking is to disabble it right after new prompt is    
 pushed to the top so that when user decied to view chat history, they can and dont have to wait for the         
steaming to complete. Will that affect streaming if I disable it focus mode while it has not completed. what     
is your thought, no code yet 

Chat Session flow when user enters a new prompt
1.	User enters new prompt
2.	User prompt appears on the top of the screen and chat history is hidden
3.	Llm streams response
4.	Use cannot scroll up to view chat history when streaming
What I want
1.	User enters a new prompt
2.	User prompt appears on the top of the screen and chat history is hidden
3.	Llms streams response
5.	User can be able to scroll up to view chat history when streaming
I want you implement this. Change I want. Important note: The users prompt must always appear on the top of the screen and chat history must be hidden. We just want users to be able to view chat history if they want to by scrolling up when llm is still streaming.



#Important
1. ✅ FIXED: In querybranch session, follow up conversation is now working.