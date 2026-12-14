using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace ExamDesk
{
    // Names match the solver and persisted MongoDB snapshots. No transport-specific DTOs.
    internal sealed class Slot
    {
        public string slotId, date, time;
        public int invigilators, maxRooms;
        public string DayLabel()
        {
            return DateTime.ParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture).ToString("dd/MM/yyyy", CultureInfo.InvariantCulture);
        }

        public string Label()
        {
            return DayLabel() + "  ·  " + time + "  ·  " + slotId;
        }
    }

    internal sealed class Room
    {
        public string roomId, building;
        public int capacity;
        public bool lab;
        public string[] availableSlotIds;
    }

    internal class Course
    {
        public string courseId, name, lecturer;
        public int enrolled;
        public int? durationMinutes;
        public bool requireLab;
        public string[] allowedSlotIds, conflictIds;
    }

    internal sealed class InputRow : Course
    {
        public string[] studentIds;
    }

    internal sealed class Registration
    {
        public string courseId, studentId;
    }

    internal sealed class Catalog
    {
        public int invigilatorsPerRoom = 2;
        public Slot[] slots = new Slot[0];
        public Room[] rooms = new Room[0];
        public Course[] courses = new Course[0];
        public Registration[] enrollments = new Registration[0];
        public object Snapshot(Config config, string runId)
        {
            return new
            {
                // Only the shared solver schema needs these keys. The native dataset belongs to this run.
                semesterId = runId,
                catalogVersion = 1,
                invigilatorsPerRoom,
                slots,
                rooms,
                courses,
                enrollments,
                config.weights
            };
        }

        // Two editable time slots are the starting configuration for a new input sheet.
        public static Catalog Fresh()
        {
            string date = DateTime.Today.AddDays(7).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            return new Catalog
            {
                slots = new[]
                {
                    new Slot { slotId = "C1", date = date, time = "07:30", maxRooms = 3, invigilators = 6 },
                    new Slot { slotId = "C2", date = date, time = "13:30", maxRooms = 3, invigilators = 6 }
                }
            };
        }
    }

    internal sealed class Config
    {
        public string[] roomIds, algorithms =
        {
            "DSATUR",
            "WP"
        };
        public int[] seeds =
        {
            17,
            31
        };
        public int limitMs = 20000, maxRlSteps = 40;
        public bool enableRl = false;
        public double[] weights =
        {
            3,
            1,
            5,
            2
        };
        public void Use(Catalog c)
        {
            roomIds = c.rooms.Select(r => r.roomId).ToArray();
        }
    }

    internal sealed class Allocation
    {
        public string roomId, building;
        public int allocated, capacity;
    }

    internal sealed class Exam
    {
        public string courseId, date, slotId;
        public int enrolled;
        public Allocation[] rooms;
    }

    internal sealed class Run
    {
        public string algorithm, status, reason, optimization, modelVersion;
        public int seed;
        public int? slotsUsed;
        public double? baselinePenalty, finalPenalty, elapsedMs;
        public Exam[] schedule;
        public bool Valid()
        {
            return status == "SUCCEEDED" && schedule != null && schedule.Length > 0;
        }

        public override string ToString()
        {
            return algorithm + "   ·   Seed " + seed + (Valid() ? "   ·   " + schedule.Select(e => e.slotId).Distinct().Count() + " ca   ·   " + finalPenalty.GetValueOrDefault().ToString("0.##") + " điểm phạt" : "   ·   " + Status.Text(status));
        }
    }

    internal sealed class HistoryItem
    {
        public string id, createdAt, status;
        public int runsTotal, succeeded;
        public int? courseCount, slotCount;
    }

    internal sealed class Reply
    {
        public string type, message, source, field, status;
        public int line, finished, total, mongoPid;
        public Catalog catalog;
        public Config config;
        public Run[] runs;
        public InputRow[] rows;
        public Slot[] slots;
        public Room[] rooms;
        public HistoryItem[] items;
    }

    internal static class Status
    {
        public static string Text(string value)
        {
            switch (value)
            {
                case "SUCCEEDED":
                    return "Thành công";
                case "COMPLETED":
                    return "Hoàn tất";
                case "CANCELLED":
                    return "Đã hủy";
                case "SKIPPED":
                    return "Đã bỏ qua";
                case "TIMEOUT":
                    return "Hết thời gian";
                case "INTERRUPTED":
                    return "Gián đoạn";
                case "PENDING":
                    return "Đang chờ";
                case "RUNNING":
                    return "Đang chạy";
                default:
                    return "Không có lịch";
            }
        }
    }
}
