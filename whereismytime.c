#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

struct timelog {
    int id;
    char date[12];
    char category[30];
    char activity[40];
    char detail[60];
    int startHour;
    int startMin;
    int endHour;
    int endMin;
};

typedef struct timelog Log;

Log *logs = NULL;
int logCount = 0;
int nextId = 1;

void addLog(void);
void displayAll(void);
void showDay(void);
void searchLog(void);
void updateLog(void);
void deleteLog(void);
void whereDidTimeGo(void);
void saveLogs(void);
void loadLogs(void);
void loadExampleDay(void);
void clearInput(void);
int readInt(void);
void readText(char *buf, int size);
int minutesOf(int hour, int minute);
int durationOf(Log item);
void printDuration(int mins);
void printClock(int hour, int minute);
int findById(int id);
void sortDay(Log *day, int n);
int sameDate(Log item, const char *date);
int validClock(int hour, int minute);
void todayText(char *buf);

int main(void) {
    int choice;

    logs = (Log *)calloc(1, sizeof(Log));
    if (logs == NULL) {
        printf("\nMemory allocation failed!\n");
        return 1;
    }

    while (1) {
        printf("\n====================================");
        printf("\n         WHERE IS MY TIME");
        printf("\n    Personal time intelligence");
        printf("\n====================================");
        printf("\n1. Add activity");
        printf("\n2. Display all logs");
        printf("\n3. Show my day");
        printf("\n4. Search activity");
        printf("\n5. Update a log");
        printf("\n6. Delete a log");
        printf("\n7. Where did my time go");
        printf("\n8. Save logs to file");
        printf("\n9. Load logs from file");
        printf("\n10. Load example day");
        printf("\n11. Exit");
        printf("\n------------------------------------");
        printf("\nEnter your choice: ");
        choice = readInt();

        switch (choice) {
            case 1: addLog(); break;
            case 2: displayAll(); break;
            case 3: showDay(); break;
            case 4: searchLog(); break;
            case 5: updateLog(); break;
            case 6: deleteLog(); break;
            case 7: whereDidTimeGo(); break;
            case 8: saveLogs(); break;
            case 9: loadLogs(); break;
            case 10: loadExampleDay(); break;
            case 11:
                free(logs);
                printf("\nMemory freed. Thank you!\n");
                return 0;
            default:
                printf("\nInvalid choice! Try again.\n");
        }
    }
}

void clearInput(void) {
    int c;
    while ((c = getchar()) != '\n' && c != EOF) {
    }
}

int readInt(void) {
    int value;
    if (scanf("%d", &value) != 1) {
        clearInput();
        return -1;
    }
    return value;
}

void readText(char *buf, int size) {
    char temp[80];
    if (scanf(" %79[^\n]", temp) != 1) {
        buf[0] = '\0';
        clearInput();
        return;
    }
    strncpy(buf, temp, size - 1);
    buf[size - 1] = '\0';
}

int validClock(int hour, int minute) {
    return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
}

int minutesOf(int hour, int minute) {
    return hour * 60 + minute;
}

int durationOf(Log item) {
    return minutesOf(item.endHour, item.endMin) - minutesOf(item.startHour, item.startMin);
}

void printDuration(int mins) {
    int h;
    int m;
    if (mins < 0) {
        mins = 0;
    }
    h = mins / 60;
    m = mins % 60;
    if (h && m) {
        printf("%dh %dm", h, m);
    } else if (h) {
        printf("%dh", h);
    } else {
        printf("%dm", m);
    }
}

void printClock(int hour, int minute) {
    printf("%02d:%02d", hour, minute);
}

int findById(int id) {
    int i;
    for (i = 0; i < logCount; i++) {
        if (logs[i].id == id) {
            return i;
        }
    }
    return -1;
}

int sameDate(Log item, const char *date) {
    return strcmp(item.date, date) == 0;
}

void todayText(char *buf) {
    time_t now = time(NULL);
    struct tm *local = localtime(&now);
    sprintf(buf, "%04d-%02d-%02d", local->tm_year + 1900, local->tm_mon + 1, local->tm_mday);
}

void sortDay(Log *day, int n) {
    int i;
    int j;
    for (i = 0; i < n - 1; i++) {
        for (j = i + 1; j < n; j++) {
            if (minutesOf(day[j].startHour, day[j].startMin) < minutesOf(day[i].startHour, day[i].startMin)) {
                Log temp = day[i];
                day[i] = day[j];
                day[j] = temp;
            }
        }
    }
}

int readClock(const char *label, int *hour, int *minute) {
    printf("%s (hour minute): ", label);
    if (scanf("%d %d", hour, minute) != 2) {
        clearInput();
        printf("\nEnter time as hour and minute, for example 10 15.\n");
        return 0;
    }
    if (!validClock(*hour, *minute)) {
        printf("\nTime must be between 00 00 and 23 59.\n");
        return 0;
    }
    return 1;
}

/* Add a new activity log */
void addLog(void) {
    Log *temp;
    int startHour, startMin, endHour, endMin;

    temp = (Log *)realloc(logs, (logCount + 1) * sizeof(Log));
    if (temp == NULL) {
        printf("\nMemory allocation failed!\n");
        return;
    }
    logs = temp;

    logs[logCount].id = nextId++;
    printf("\nEnter date (YYYY-MM-DD): ");
    scanf("%11s", logs[logCount].date);
    printf("Enter category: ");
    readText(logs[logCount].category, 30);
    printf("Enter activity: ");
    readText(logs[logCount].activity, 40);
    printf("What are you working on: ");
    readText(logs[logCount].detail, 60);

    if (!readClock("Start", &startHour, &startMin) || !readClock("End", &endHour, &endMin)) {
        return;
    }
    if (minutesOf(endHour, endMin) <= minutesOf(startHour, startMin)) {
        printf("\nEnd time must be after start time.\n");
        return;
    }

    logs[logCount].startHour = startHour;
    logs[logCount].startMin = startMin;
    logs[logCount].endHour = endHour;
    logs[logCount].endMin = endMin;
    logCount++;
    printf("\nActivity added successfully!\n");
}

void printOne(Log item) {
    printf("\nId: %d", item.id);
    printf("\nDate: %s", item.date);
    printf("\nCategory: %s", item.category);
    printf("\nActivity: %s", item.activity);
    printf("\nDetail: %s", item.detail);
    printf("\nTime: ");
    printClock(item.startHour, item.startMin);
    printf(" - ");
    printClock(item.endHour, item.endMin);
    printf(" (");
    printDuration(durationOf(item));
    printf(")\n");
}

/* Display every saved log */
void displayAll(void) {
    int i;
    if (logCount == 0) {
        printf("\nNo activity logs found!\n");
        return;
    }

    printf("\nId\tDate\t\tActivity\t\tTime\n");
    printf("----------------------------------------------------------------\n");
    for (i = 0; i < logCount; i++) {
        printf("%d\t%s\t%s\t\t", logs[i].id, logs[i].date, logs[i].activity);
        printClock(logs[i].startHour, logs[i].startMin);
        printf("-");
        printClock(logs[i].endHour, logs[i].endMin);
        printf("\n");
    }
}

int collectDay(const char *date, Log *day) {
    int i;
    int n = 0;
    for (i = 0; i < logCount; i++) {
        if (sameDate(logs[i], date)) {
            day[n++] = logs[i];
        }
    }
    sortDay(day, n);
    return n;
}

/* Chronological day, with untracked stretches left unlabeled as wasted */
void showDay(void) {
    char date[12];
    Log *day;
    int n, i, cursor;

    if (logCount == 0) {
        printf("\nNo activity logs found!\n");
        return;
    }

    printf("\nEnter date (YYYY-MM-DD): ");
    scanf("%11s", date);
    day = (Log *)malloc(logCount * sizeof(Log));
    if (day == NULL) {
        printf("\nMemory allocation failed!\n");
        return;
    }
    n = collectDay(date, day);
    if (n == 0) {
        printf("\nNo logs on %s.\n", date);
        free(day);
        return;
    }

    printf("\n%s\n", date);
    printf("------------------------------------------------\n");
    cursor = 0;
    for (i = 0; i < n; i++) {
        int start = minutesOf(day[i].startHour, day[i].startMin);
        int end = minutesOf(day[i].endHour, day[i].endMin);
        if (start - cursor >= 5) {
            printf("Untracked          ");
            printClock(cursor / 60, cursor % 60);
            printf(" - ");
            printClock(start / 60, start % 60);
            printf(" (");
            printDuration(start - cursor);
            printf(")\n");
        }
        printf("%-18s ", day[i].activity);
        printClock(day[i].startHour, day[i].startMin);
        printf(" - ");
        printClock(day[i].endHour, day[i].endMin);
        printf("  %s", day[i].detail);
        printf("  [");
        printDuration(durationOf(day[i]));
        printf("]\n");
        if (end > cursor) {
            cursor = end;
        }
    }
    if (1440 - cursor >= 5) {
        printf("Untracked          ");
        printClock(cursor / 60, cursor % 60);
        printf(" - 24:00 (");
        printDuration(1440 - cursor);
        printf(")\n");
    }
    printf("\nUntracked means there is no log. It is not counted as wasted time.\n");
    free(day);
}

/* Search logs by activity name */
void searchLog(void) {
    char name[40];
    int i, found = 0;

    if (logCount == 0) {
        printf("\nNo activity logs found!\n");
        return;
    }

    printf("\nEnter activity to search: ");
    readText(name, 40);
    for (i = 0; i < logCount; i++) {
        if (strcmp(logs[i].activity, name) == 0) {
            printOne(logs[i]);
            found = 1;
        }
    }
    if (!found) {
        printf("\nActivity not found!\n");
    }
}

/* Update one field of a log */
void updateLog(void) {
    int id, index, choice;
    int hour, minute;

    if (logCount == 0) {
        printf("\nNo activity logs found!\n");
        return;
    }

    printf("\nEnter log id to update: ");
    id = readInt();
    index = findById(id);
    if (index == -1) {
        printf("\nLog not found!\n");
        return;
    }

    printf("What do you want to update?\n");
    printf("1. Date\n2. Category\n3. Activity\n4. Detail\n5. Start time\n6. End time\nEnter choice: ");
    choice = readInt();

    if (choice == 1) {
        printf("Enter new date (YYYY-MM-DD): ");
        scanf("%11s", logs[index].date);
    } else if (choice == 2) {
        printf("Enter new category: ");
        readText(logs[index].category, 30);
    } else if (choice == 3) {
        printf("Enter new activity: ");
        readText(logs[index].activity, 40);
    } else if (choice == 4) {
        printf("Enter new detail: ");
        readText(logs[index].detail, 60);
    } else if (choice == 5) {
        if (!readClock("New start", &hour, &minute)) {
            return;
        }
        if (minutesOf(logs[index].endHour, logs[index].endMin) <= minutesOf(hour, minute)) {
            printf("\nStart time must be before the end time.\n");
            return;
        }
        logs[index].startHour = hour;
        logs[index].startMin = minute;
    } else if (choice == 6) {
        if (!readClock("New end", &hour, &minute)) {
            return;
        }
        if (minutesOf(hour, minute) <= minutesOf(logs[index].startHour, logs[index].startMin)) {
            printf("\nEnd time must be after the start time.\n");
            return;
        }
        logs[index].endHour = hour;
        logs[index].endMin = minute;
    } else {
        printf("\nInvalid choice!\n");
        return;
    }

    printf("\nLog updated successfully!\n");
}

/* Delete a log and shrink memory */
void deleteLog(void) {
    int id, index, j;
    Log *temp;

    if (logCount == 0) {
        printf("\nNo activity logs found!\n");
        return;
    }

    printf("\nEnter log id to delete: ");
    id = readInt();
    index = findById(id);
    if (index == -1) {
        printf("\nLog not found!\n");
        return;
    }

    for (j = index; j < logCount - 1; j++) {
        logs[j] = logs[j + 1];
    }
    logCount--;

    if (logCount == 0) {
        temp = (Log *)calloc(1, sizeof(Log));
    } else {
        temp = (Log *)realloc(logs, logCount * sizeof(Log));
    }
    if (temp != NULL) {
        logs = temp;
    }
    printf("\nLog deleted successfully!\n");
}

/* Category totals for one date */
void whereDidTimeGo(void) {
    char date[12];
    int i, j, total = 0, found = 0;
    struct tally {
        char name[30];
        int mins;
    } groups[30];
    int groupCount = 0;

    if (logCount == 0) {
        printf("\nNo activity logs found!\n");
        return;
    }

    printf("\nEnter date (YYYY-MM-DD): ");
    scanf("%11s", date);

    for (i = 0; i < logCount; i++) {
        int mins, placed = 0;
        if (!sameDate(logs[i], date)) {
            continue;
        }
        found = 1;
        mins = durationOf(logs[i]);
        if (strcmp(logs[i].activity, "Sleep") == 0) {
            continue;
        }
        total += mins;
        for (j = 0; j < groupCount; j++) {
            if (strcmp(groups[j].name, logs[i].category) == 0) {
                groups[j].mins += mins;
                placed = 1;
                break;
            }
        }
        if (!placed && groupCount < 30) {
            strncpy(groups[groupCount].name, logs[i].category, 29);
            groups[groupCount].name[29] = '\0';
            groups[groupCount].mins = mins;
            groupCount++;
        }
    }

    if (!found) {
        printf("\nNo logs on %s.\n", date);
        return;
    }

    printf("\nWhere did tracked time go on %s?\n", date);
    printf("------------------------------------------------\n");
    printf("Activity\t\tCategory\t\tTime\n");
    for (i = 0; i < logCount; i++) {
        if (!sameDate(logs[i], date) || strcmp(logs[i].activity, "Sleep") == 0) {
            continue;
        }
        printf("%-16s\t%-12s\t", logs[i].detail, logs[i].category);
        printDuration(durationOf(logs[i]));
        printf("\n");
    }
    printf("------------------------------------------------\n");
    for (i = 0; i < groupCount; i++) {
        printf("%s: ", groups[i].name);
        printDuration(groups[i].mins);
        printf("\n");
    }
    printf("Time tracked: ");
    printDuration(total);
    printf("\n");
}

void saveLogs(void) {
    FILE *fp;
    int i;
    fp = fopen("timelog.txt", "w");
    if (fp == NULL) {
        printf("\nCould not open timelog.txt\n");
        return;
    }
    for (i = 0; i < logCount; i++) {
        fprintf(fp, "%d|%s|%s|%s|%s|%d|%d|%d|%d\n",
            logs[i].id, logs[i].date, logs[i].category, logs[i].activity, logs[i].detail,
            logs[i].startHour, logs[i].startMin, logs[i].endHour, logs[i].endMin);
    }
    fclose(fp);
    printf("\nSaved %d log(s) to timelog.txt\n", logCount);
}

void rememberId(int id) {
    if (id >= nextId) {
        nextId = id + 1;
    }
}

void loadLogs(void) {
    FILE *fp;
    char line[220];
    Log *temp;

    fp = fopen("timelog.txt", "r");
    if (fp == NULL) {
        printf("\nCould not open timelog.txt\n");
        return;
    }

    while (fgets(line, sizeof(line), fp) != NULL) {
        Log item;
        if (sscanf(line, "%d|%11[^|]|%29[^|]|%39[^|]|%59[^|]|%d|%d|%d|%d",
            &item.id, item.date, item.category, item.activity, item.detail,
            &item.startHour, &item.startMin, &item.endHour, &item.endMin) != 9) {
            continue;
        }
        temp = (Log *)realloc(logs, (logCount + 1) * sizeof(Log));
        if (temp == NULL) {
            printf("\nMemory allocation failed!\n");
            break;
        }
        logs = temp;
        logs[logCount++] = item;
        rememberId(item.id);
    }
    fclose(fp);
    printf("\nLogs loaded from timelog.txt. Total logs: %d\n", logCount);
}

void addReady(const char *date, const char *category, const char *activity, const char *detail,
    int sh, int sm, int eh, int em) {
    Log *temp = (Log *)realloc(logs, (logCount + 1) * sizeof(Log));
    if (temp == NULL) {
        return;
    }
    logs = temp;
    logs[logCount].id = nextId++;
    strncpy(logs[logCount].date, date, 11);
    logs[logCount].date[11] = '\0';
    strncpy(logs[logCount].category, category, 29);
    logs[logCount].category[29] = '\0';
    strncpy(logs[logCount].activity, activity, 39);
    logs[logCount].activity[39] = '\0';
    strncpy(logs[logCount].detail, detail, 59);
    logs[logCount].detail[59] = '\0';
    logs[logCount].startHour = sh;
    logs[logCount].startMin = sm;
    logs[logCount].endHour = eh;
    logs[logCount].endMin = em;
    logCount++;
}

/* The same illustrative day used on the website dashboard */
void loadExampleDay(void) {
    char date[12];
    todayText(date);
    addReady(date, "Rest", "Sleep", "Sleep", 0, 0, 7, 30);
    addReady(date, "Study", "Classes", "Morning lecture", 8, 0, 10, 0);
    addReady(date, "Study", "Studying", "DSA practice", 10, 15, 12, 15);
    addReady(date, "Health", "Exercise", "Strength session", 14, 0, 15, 0);
    addReady(date, "Personal", "Personal", "Errands and reading", 15, 30, 16, 30);
    addReady(date, "Entertainment", "Gaming", "Evening game", 17, 0, 19, 0);
    addReady(date, "Health", "Walking", "Neighborhood walk", 19, 30, 20, 0);
    addReady(date, "Entertainment", "Social media", "Catching up", 20, 15, 20, 45);
    printf("\nExample day loaded for %s.\n", date);
    printf("Tracked time is 9h. Study is 4h. Personal is 1h. Activities logged: 7.\n");
    printf("Sleep is stored too, and it is kept out of the tracked total.\n");
}
